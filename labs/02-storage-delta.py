# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 2 · Lakehouse storage: Delta Lake by hand
# MAGIC Course: **Databricks from first principles** · Module: Lakehouse storage · About 20 minutes
# MAGIC
# MAGIC **What you'll see for real:**
# MAGIC 1. Every write is a numbered **commit** in the Delta log.
# MAGIC 2. **Time travel**: read an old version, then restore it.
# MAGIC 3. **MERGE**: update and insert in one atomic step, plus the **change feed**.
# MAGIC 4. **Small files** and how `OPTIMIZE` with **liquid clustering** fixes them.
# MAGIC
# MAGIC Run on *Serverless* compute, top to bottom. Guess each **Predict** before you run.

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")
print("Using", CATALOG + "." + SCHEMA)

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. A table is files plus a log
# MAGIC We create a small `customers` table with the change feed switched on.

# COMMAND ----------

# MAGIC %sql
# MAGIC CREATE OR REPLACE TABLE customers (id INT, name STRING, city STRING)
# MAGIC   TBLPROPERTIES (delta.enableChangeDataFeed = true);
# MAGIC INSERT INTO customers VALUES (1, 'An', 'Hanoi'), (2, 'Binh', 'Hue'), (3, 'Chi', 'Da Nang');

# COMMAND ----------

# MAGIC %md
# MAGIC **Predict:** how many versions does the table have now?

# COMMAND ----------

# MAGIC %sql
# MAGIC DESCRIBE HISTORY customers

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Mistakes and time travel
# MAGIC Oops: an update with a bad condition moves *everyone* to Saigon, then a delete removes a customer.

# COMMAND ----------

# MAGIC %sql
# MAGIC UPDATE customers SET city = 'Saigon';
# MAGIC DELETE FROM customers WHERE id = 3;

# COMMAND ----------

# MAGIC %md
# MAGIC Nothing was overwritten in place. Old files are still there, so we can read the past.
# MAGIC
# MAGIC **Predict:** what does version 1 contain?

# COMMAND ----------

# MAGIC %sql
# MAGIC SELECT * FROM customers VERSION AS OF 1 ORDER BY id

# COMMAND ----------

# MAGIC %sql
# MAGIC RESTORE TABLE customers TO VERSION AS OF 1;
# MAGIC SELECT * FROM customers ORDER BY id;

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. MERGE: upsert in one commit
# MAGIC New data arrives: Binh moved, Dung is new. MERGE matches on `id`, updates matches and inserts the rest, all or nothing.

# COMMAND ----------

# MAGIC %sql
# MAGIC CREATE OR REPLACE TEMP VIEW updates AS
# MAGIC   SELECT * FROM VALUES (2, 'Binh', 'Can Tho'), (4, 'Dung', 'Hanoi') AS t(id, name, city);
# MAGIC
# MAGIC MERGE INTO customers AS c
# MAGIC USING updates AS u ON c.id = u.id
# MAGIC WHEN MATCHED THEN UPDATE SET *
# MAGIC WHEN NOT MATCHED THEN INSERT *;

# COMMAND ----------

# MAGIC %md
# MAGIC The **change feed** lists row-level changes per commit. Downstream tables can read just these instead of the whole table.
# MAGIC
# MAGIC **Predict:** which `_change_type` values will the MERGE commit show?

# COMMAND ----------

last = spark.sql("DESCRIBE HISTORY customers").agg({"version": "max"}).first()[0]
changes = spark.sql(f"SELECT id, name, city, _change_type, _commit_version FROM table_changes('customers', {last}) ORDER BY id, _change_type")
display(changes)

# COMMAND ----------

# MAGIC %md
# MAGIC ## 4. Small files, OPTIMIZE and liquid clustering
# MAGIC Every small write adds files. Many tiny files make reads slow, because each file costs an open and a listing.
# MAGIC We write 20 tiny batches into a table clustered by `customer_id`.

# COMMAND ----------

from pyspark.sql import functions as F

spark.sql("""CREATE OR REPLACE TABLE events (customer_id INT, amount DOUBLE) CLUSTER BY (customer_id)
  TBLPROPERTIES ('delta.autoOptimize.autoCompact' = 'false')""")   # no automatic clean-up: we want to see the mess
for b in range(20):
    (spark.range(500)
        .select(((F.col("id") * 7 + b) % 1000).cast("int").alias("customer_id"), (F.rand(b) * 100).alias("amount"))
        .write.mode("append").saveAsTable("events"))

before = spark.sql("DESCRIBE DETAIL events").first()["numFiles"]
print("Files before OPTIMIZE:", before)

# COMMAND ----------

# MAGIC %md
# MAGIC **Predict:** after `OPTIMIZE`, more files or fewer?

# COMMAND ----------

spark.sql("OPTIMIZE events")
after = spark.sql("DESCRIBE DETAIL events").first()["numFiles"]
print(f"Files: {before} -> {after}")
display(spark.sql("DESCRIBE DETAIL events").select("numFiles", "clusteringColumns", "sizeInBytes"))

# COMMAND ----------

# MAGIC %md
# MAGIC Changing the clustering key later is a metadata change, not a rewrite. New `OPTIMIZE` runs use the new key.

# COMMAND ----------

# MAGIC %sql
# MAGIC ALTER TABLE events CLUSTER BY (customer_id, amount);
# MAGIC DESCRIBE DETAIL events;

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself

# COMMAND ----------

rows = {r["id"]: r["city"] for r in spark.table("customers").collect()}
assert rows == {1: "Hanoi", 2: "Can Tho", 3: "Da Nang", 4: "Hanoi"}, rows
kinds = {r["_change_type"] for r in changes.collect()}
assert kinds == {"update_preimage", "update_postimage", "insert"}, kinds
assert after < before, "OPTIMIZE should compact many small files into fewer"
print("Passed: commits, time travel, MERGE, change feed and compaction.")

# COMMAND ----------

# MAGIC %md
# MAGIC ## Try more
# MAGIC * `SELECT * FROM customers TIMESTAMP AS OF '...'`: time travel by time instead of version.
# MAGIC * On Free Edition, try `ALTER TABLE events CLUSTER BY AUTO` and let predictive optimization pick keys.
# MAGIC
# MAGIC **First principle:** never change a file, only add new ones and record the change in a log. Everything else (history, undo, safe concurrency) follows.
