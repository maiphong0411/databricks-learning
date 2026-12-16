# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 1 · Foundations: Spark in your hands
# MAGIC Course: **Databricks from first principles** · Module: Foundations · About 15 minutes
# MAGIC
# MAGIC **What you'll see for real:**
# MAGIC 1. Spark is *lazy*: building a plan costs nothing, only an action runs work.
# MAGIC 2. Data is split into *partitions*, one task each.
# MAGIC 3. Some steps need a *shuffle* (rows move between machines), and the plan shows it.
# MAGIC
# MAGIC **How to run:** attach to *Serverless* compute (the only option on Free Edition), then run cells top to bottom with **Shift+Enter**.
# MAGIC Before each cell, read the **Predict** line and guess. Then check.

# COMMAND ----------

# Where the labs keep their tables. Free Edition gives you the `workspace` catalog.
CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")
print("Using", CATALOG + "." + SCHEMA)

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. Lazy: a plan is free
# MAGIC **Predict:** we describe 20 million rows, then filter and add a column. How long does this cell take?

# COMMAND ----------

import time
from pyspark.sql import functions as F

t = time.time()
numbers = spark.range(0, 20_000_000)                       # 0 .. 19,999,999
evens = numbers.filter(F.col("id") % 2 == 0).withColumn("square", F.col("id") * F.col("id"))
print(f"Built the plan in {time.time() - t:.3f} s. No rows were touched yet.")

# COMMAND ----------

# MAGIC %md
# MAGIC Now an **action**. `count()` needs an answer, so Spark must finally run the plan.
# MAGIC
# MAGIC **Predict:** how many even numbers are there?

# COMMAND ----------

t = time.time()
n = evens.count()
print(f"{n:,} rows, counted in {time.time() - t:.2f} s")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Partitions: the unit of parallel work
# MAGIC Spark cuts the data into pieces called partitions. Each piece becomes one task on one core.
# MAGIC We ask every row which partition it lives in.

# COMMAND ----------

parts = numbers.select(F.spark_partition_id().alias("partition")).groupBy("partition").count().orderBy("partition")
display(parts)
print("Partitions:", parts.count())

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Narrow vs wide: find the shuffle
# MAGIC * **Narrow** steps (filter, add a column) work on each partition alone.
# MAGIC * **Wide** steps (group by, join) need rows with the same key together, so rows move. That move is a **shuffle**, shown as `Exchange` in the plan.
# MAGIC
# MAGIC **Predict:** which of the two plans below contains `Exchange`?

# COMMAND ----------

print("---- narrow: filter + new column ----")
evens.explain()

print("---- wide: group by last digit ----")
by_digit = numbers.groupBy((F.col("id") % 10).alias("last_digit")).count()
by_digit.explain()

# COMMAND ----------

display(by_digit.orderBy("last_digit"))

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself
# MAGIC Run the cell. If it prints *Passed*, you have the answers right.

# COMMAND ----------

assert n == 10_000_000, "There should be 10 million even numbers"
assert by_digit.count() == 10, "Ten possible last digits: 0..9"
assert by_digit.filter("last_digit = 7").first()["count"] == 2_000_000
print("Passed: lazy plans, partitions and shuffles, seen for real.")

# COMMAND ----------

# MAGIC %md
# MAGIC ## Try more
# MAGIC * Change `20_000_000` to `200_000_000`. Does the plan cell get slower? Does the count?
# MAGIC * Open **View → Spark UI** or the cell's *See performance* link and find the stage boundary created by the shuffle.
# MAGIC
# MAGIC **First principle:** describing work is free; moving data is what costs time.
