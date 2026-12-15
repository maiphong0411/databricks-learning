# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 3 · Compute: time is money
# MAGIC Course: **Databricks from first principles** · Module: Compute · About 15 minutes
# MAGIC
# MAGIC **What you'll see for real:**
# MAGIC 1. Work grows with data: double the rows, roughly double the time.
# MAGIC 2. The cheapest byte is one you never read: **data skipping**.
# MAGIC 3. How seconds turn into **DBUs** and money.
# MAGIC
# MAGIC Free Edition runs everything on *Serverless* compute: you never size a cluster, you pay (in quota) only while work runs.

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")
print("Spark version:", spark.version)

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. Work grows with data
# MAGIC **Predict:** if 4 million rows take *t* seconds, how long do 64 million take?

# COMMAND ----------

import time
from pyspark.sql import functions as F

def timed(n):
    df = spark.range(n).select((F.col("id") % 1000).alias("k"), (F.col("id") * 3 % 97).alias("v"))
    t = time.time()
    df.groupBy("k").agg(F.sum("v")).collect()   # collect = run it for real
    return time.time() - t

timed(1_000_000)                                 # warm-up: the first query pays start-up costs
results = [(n, timed(n)) for n in (4_000_000, 16_000_000, 64_000_000)]
for n, s in results:
    print(f"{n:>12,} rows  {s:6.2f} s  {'#' * max(1, int(s * 10))}")

# COMMAND ----------

# MAGIC %md
# MAGIC Was it 16x slower? Probably not. Every query pays a fixed cost (planning, scheduling tasks) and the cores work in parallel,
# MAGIC so small queries look almost free. Keep growing the data and time grows with it, because the *machine-seconds* needed grow with the bytes.
# MAGIC Timings jump around on shared serverless compute: run the cell twice and compare.

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Read less: data skipping
# MAGIC The cheapest byte is the one you never read. Delta stores the **min and max** of each column for every file.
# MAGIC If a query asks for `day = 42` and a file holds days 100 to 120, Spark skips that file without opening it.
# MAGIC
# MAGIC We write a year of sales, laid out so each file holds a narrow range of days (liquid clustering keeps this layout for you).

# COMMAND ----------

# Turn off write-time file merging for this demo, so the 20 files stay visible
spark.sql("""CREATE OR REPLACE TABLE sales (day INT, store INT, amount DOUBLE)
  TBLPROPERTIES ('delta.autoOptimize.optimizeWrite' = 'false', 'delta.autoOptimize.autoCompact' = 'false')""")
(spark.range(2_000_000)
   .select((F.col("id") % 365).cast("int").alias("day"),
           (F.col("id") % 5000).cast("int").alias("store"),
           (F.rand(7) * 100).alias("amount"))
   .repartitionByRange(20, "day")               # 20 files, each a range of days
   .write.mode("append").saveAsTable("sales"))
display(spark.sql("DESCRIBE DETAIL sales").select("numFiles", "sizeInBytes"))

# COMMAND ----------

# MAGIC %md
# MAGIC Every row can tell you which file it lives in (`_metadata.file_path`). Here is the min and max day of each file: the same stats Delta keeps.
# MAGIC
# MAGIC **Predict:** how many of the 20 files can contain `day = 42`?

# COMMAND ----------

files = spark.sql("""
  SELECT _metadata.file_path AS file, min(day) AS min_day, max(day) AS max_day, count(*) AS rows
  FROM sales GROUP BY 1 ORDER BY min_day""")
display(files)
total_files = files.count()
needed = files.filter("min_day <= 42 AND 42 <= max_day").count()
print(f"day = 42 needs {needed} of {total_files} files. The other {total_files - needed} are skipped.")

# COMMAND ----------

# MAGIC %md
# MAGIC In the plan, the filter is handed to the scan (`PushedFilters` / data filters), and `ReadSchema` lists only the columns the query uses.
# MAGIC On Databricks, run the query and open **See performance → Query profile** to see *files read* versus *files pruned*.

# COMMAND ----------

spark.sql("SELECT sum(amount) FROM sales WHERE day = 42").explain()

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Seconds to money
# MAGIC Price = **DBUs used × price per DBU**. DBUs grow with the size of the compute and the time it runs.
# MAGIC The numbers below are illustrative; real prices depend on cloud, region, tier and product.

# COMMAND ----------

DBU_PER_HOUR = 4        # illustrative: a small serverless workload
PRICE_PER_DBU = 0.70    # illustrative USD; check your cloud's pricing page

def monthly_cost(seconds, runs_per_day=24, days=30):
    dbu = DBU_PER_HOUR * seconds / 3600 * runs_per_day * days
    return dbu, dbu * PRICE_PER_DBU

for n, s in results:
    dbu, usd = monthly_cost(s)
    print(f"{n:>12,} rows, hourly: {dbu:7.3f} DBU/month ≈ ${usd:,.2f}/month")
print(f"Skipping {total_files - needed} of {total_files} files cuts the scan work by about {(total_files - needed) / total_files:.0%}.")

# COMMAND ----------

# MAGIC %md
# MAGIC Real usage lives in the `system.billing.usage` table. Free Edition or your role may not have access, so this cell is optional.

# COMMAND ----------

# LAB: databricks-only  (needs access to system tables)
try:
    display(spark.sql("""
        SELECT usage_date, billing_origin_product, round(sum(usage_quantity), 3) AS dbus
        FROM system.billing.usage
        WHERE usage_date >= current_date() - INTERVAL 7 DAYS
        GROUP BY ALL ORDER BY usage_date DESC"""))
except Exception as e:
    print("No access to system.billing.usage here:", str(e)[:120])

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself

# COMMAND ----------

assert len(results) == 3
assert spark.table("sales").count() == 2_000_000
assert total_files >= 10 and needed <= 2, f"day 42 should live in 1-2 files, not {needed}"
print(f"Passed. A filter on a well-laid-out column reads {needed} of {total_files} files.")

# COMMAND ----------

# MAGIC %md
# MAGIC **First principle:** you pay for machine-time. Reduce the bytes you read before you add machines.
