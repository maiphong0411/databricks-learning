# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 4 · Data engineering: bronze, silver, gold with Auto Loader
# MAGIC Course: **Databricks from first principles** · Module: Data engineering · About 25 minutes
# MAGIC
# MAGIC **What you'll build:**
# MAGIC 1. Files land in a **volume** (your "landing zone").
# MAGIC 2. **Auto Loader** ingests only *new* files into a **bronze** table, remembering what it read in a checkpoint.
# MAGIC 3. A **silver** table cleans and de-duplicates; a **gold** table answers a business question.
# MAGIC 4. You make it run on a schedule with **Lakeflow Jobs** (or as a **Lakeflow Declarative Pipeline**).

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")
BASE = f"/Volumes/{CATALOG}/{SCHEMA}/lab_files"   # the volume that holds raw files
LANDING, CHECKPOINT = f"{BASE}/landing/orders", f"{BASE}/_checkpoints/bronze_orders"

# COMMAND ----------

# LAB: databricks-only  (create the volume and start clean, so you can re-run the lab)
spark.sql(f"CREATE VOLUME IF NOT EXISTS {CATALOG}.{SCHEMA}.lab_files")
dbutils.fs.rm(f"{BASE}/landing", True)
dbutils.fs.rm(f"{BASE}/_checkpoints", True)

# COMMAND ----------

spark.sql("DROP TABLE IF EXISTS bronze_orders")

import json, random
from pyspark.sql import functions as F

def drop_batch(lines):
    """Simulate an app dropping one new JSON file into the landing zone."""
    spark.createDataFrame([(json.dumps(l),) for l in lines], "value string") \
         .coalesce(1).write.mode("append").text(LANDING)

random.seed(1)
batch1 = [{"order_id": i, "customer": f"c{i % 50}", "amount": round(random.uniform(5, 200), 2),
           "day": f"2026-12-{1 + i % 14:02d}"} for i in range(1, 1001)]
drop_batch(batch1)
print("Dropped file 1 with", len(batch1), "orders")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. Bronze: ingest with Auto Loader
# MAGIC `availableNow` means: read every file not seen before, then stop. Run it on a schedule and it behaves like a cheap batch job that never re-reads old files.

# COMMAND ----------

def ingest():
    q = (spark.readStream.format("cloudFiles")
           .option("cloudFiles.format", "json")
           .option("rescuedDataColumn", "_rescued_data")        # bad values are kept here, not lost
           .schema("order_id INT, customer STRING, amount DOUBLE, day STRING")
           .load(LANDING)
           .withColumn("ingested_at", F.current_timestamp())
         .writeStream
           .option("checkpointLocation", CHECKPOINT)            # the memory of which files were read
           .trigger(availableNow=True)
           .toTable("bronze_orders"))
    q.awaitTermination()
    return spark.table("bronze_orders").count()

print("Bronze rows:", ingest())

# COMMAND ----------

# MAGIC %md
# MAGIC A second file arrives: 200 new orders, plus a duplicate of order 5 and a row whose amount is the text `"oops"`.
# MAGIC
# MAGIC **Predict:** after the next `ingest()`, how many bronze rows? (Hint: Auto Loader skips file 1.)

# COMMAND ----------

batch2 = [{"order_id": i, "customer": f"c{i % 50}", "amount": round(random.uniform(5, 200), 2),
           "day": f"2026-12-{1 + i % 14:02d}"} for i in range(1001, 1201)]
batch2 += [batch1[4], {"order_id": 1201, "customer": "c1", "amount": "oops", "day": "2026-12-14"}]
drop_batch(batch2)
bronze_count = ingest()
print("Bronze rows:", bronze_count)

# COMMAND ----------

# LAB: databricks-only  (the rescued data column is an Auto Loader feature)
display(spark.sql("SELECT order_id, amount, _rescued_data FROM bronze_orders WHERE _rescued_data IS NOT NULL"))

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Silver: clean and de-duplicate
# MAGIC Rules: drop rows without a valid amount, keep one row per `order_id` (the latest ingested), give `day` a real date type.

# COMMAND ----------

# MAGIC %sql
# MAGIC CREATE OR REPLACE TABLE silver_orders AS
# MAGIC SELECT order_id, customer, amount, to_date(day) AS day
# MAGIC FROM (
# MAGIC   SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY ingested_at DESC) AS rn
# MAGIC   FROM bronze_orders
# MAGIC   WHERE amount IS NOT NULL
# MAGIC )
# MAGIC WHERE rn = 1;
# MAGIC SELECT count(*) AS silver_rows FROM silver_orders;

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Gold: the business answer
# MAGIC Revenue and order count per day: small, fast, ready for a dashboard.

# COMMAND ----------

# MAGIC %sql
# MAGIC CREATE OR REPLACE TABLE gold_daily_revenue AS
# MAGIC SELECT day, count(*) AS orders, round(sum(amount), 2) AS revenue
# MAGIC FROM silver_orders GROUP BY day;
# MAGIC SELECT * FROM gold_daily_revenue ORDER BY day;

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself

# COMMAND ----------

assert bronze_count == 1202, f"bronze should hold 1000 + 202 rows, got {bronze_count}"
assert spark.table("silver_orders").count() == 1200, "1 duplicate and 1 bad row removed"
gold = spark.table("gold_daily_revenue")
assert gold.count() == 14 and gold.agg(F.sum("orders")).first()[0] == 1200
print("Passed: incremental ingest, cleaning and a gold table.")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 4. Make it run by itself
# MAGIC **As a Lakeflow Job:** click **Schedule** at the top of this notebook (or *Jobs & Pipelines → Create → Job*), pick *Serverless*, run every hour.
# MAGIC Add a second file with `drop_batch(...)` and watch only the new rows flow through.
# MAGIC
# MAGIC **As a Lakeflow Declarative Pipeline:** create an *ETL pipeline* and paste this SQL. The pipeline manages checkpoints, order and retries for you:
# MAGIC ```sql
# MAGIC CREATE OR REFRESH STREAMING TABLE bronze_orders AS
# MAGIC SELECT * FROM STREAM read_files('/Volumes/workspace/dbx_labs/lab_files/landing/orders', format => 'json');
# MAGIC
# MAGIC CREATE OR REFRESH MATERIALIZED VIEW gold_daily_revenue AS
# MAGIC SELECT to_date(day) AS day, count(*) AS orders, round(sum(amount), 2) AS revenue
# MAGIC FROM bronze_orders WHERE amount IS NOT NULL GROUP BY 1;
# MAGIC ```
# MAGIC Use different table names (or another schema) so the pipeline doesn't clash with the tables above.
# MAGIC
# MAGIC **First principle:** remember what you've already processed, so each run only pays for what is new.
