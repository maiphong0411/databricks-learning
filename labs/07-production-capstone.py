# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 7 · Production: tune it, ship it, prove it
# MAGIC Course: **Databricks from first principles** · Module: Production · About 30 minutes
# MAGIC
# MAGIC **What you'll do:**
# MAGIC 1. See **skew** with your own eyes, and fix it with **salting**.
# MAGIC 2. Read an **AQE** plan.
# MAGIC 3. Package work as a **Declarative Automation Bundle**.
# MAGIC 4. **Capstone:** build a gold table from messy data and make every check pass.

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. Skew: one task does all the work
# MAGIC 90% of clicks come from one huge customer. When we spread rows by customer, where do they land?
# MAGIC
# MAGIC **Predict:** out of 8 partitions, how full is the biggest one?

# COMMAND ----------

from pyspark.sql import functions as F

clicks = spark.range(2_000_000).select(
    F.when(F.col("id") % 10 < 9, F.lit(0)).otherwise(F.col("id") % 1000).alias("customer"),
    F.col("id").alias("click_id"))

def spread(df, *cols):
    sizes = (df.repartition(8, *cols).select(F.spark_partition_id().alias("p"))
               .groupBy("p").count().orderBy("p").collect())
    biggest = max(r["count"] for r in sizes)
    for r in sizes:
        print(f"partition {r['p']}: {r['count']:>9,} {'#' * int(40 * r['count'] / biggest)}")
    return biggest / sum(r["count"] for r in sizes)

skewed_share = spread(clicks, "customer")
print(f"Biggest partition holds {skewed_share:.0%} of the rows")

# COMMAND ----------

# MAGIC %md
# MAGIC The job is only as fast as that one task. **Salting** splits the hot key into pieces: `(customer, salt)` with a random salt 0..31, so the hot key is cut into 32 pieces.

# COMMAND ----------

salted = clicks.withColumn("salt", (F.rand(1) * 32).cast("int"))
salted_share = spread(salted, "customer", "salt")
print(f"Biggest partition now holds {salted_share:.0%} of the rows")

# COMMAND ----------

# MAGIC %md
# MAGIC For aggregates you then combine twice: first per `(customer, salt)`, then per `customer`. Same answer, balanced work.

# COMMAND ----------

two_step = (salted.groupBy("customer", "salt").count()
                  .groupBy("customer").agg(F.sum("count").alias("clicks")))
one_step = clicks.groupBy("customer").agg(F.count("*").alias("clicks"))
assert two_step.orderBy("customer").collect() == one_step.orderBy("customer").collect()
display(two_step.orderBy(F.desc("clicks")).limit(3))

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. AQE: the plan changes while it runs
# MAGIC **Adaptive Query Execution** re-plans after each shuffle using real sizes: it merges tiny partitions, switches to broadcast joins, and splits skewed join partitions for you.
# MAGIC Look for `AdaptiveSparkPlan` below. After the action runs, `isFinalPlan=true` shows what it actually chose.

# COMMAND ----------

customers = spark.range(1000).select(F.col("id").alias("customer"), (F.col("id") % 3).alias("tier"))
joined = clicks.join(customers, "customer").groupBy("tier").count()
joined.collect()
joined.explain()

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Ship it: Declarative Automation Bundles
# MAGIC A bundle is code + a `databricks.yml` that says what to deploy. The same files deploy to *dev* and *prod*, from your laptop or CI.
# MAGIC ```yaml
# MAGIC # databricks.yml
# MAGIC bundle:
# MAGIC   name: orders_lakehouse
# MAGIC resources:
# MAGIC   jobs:
# MAGIC     daily_orders:
# MAGIC       name: daily_orders
# MAGIC       tasks:
# MAGIC         - task_key: medallion
# MAGIC           notebook_task:
# MAGIC             notebook_path: ./04-engineering-medallion.py
# MAGIC       schedule:
# MAGIC         quartz_cron_expression: "0 0 * * * ?"
# MAGIC         timezone_id: UTC
# MAGIC targets:
# MAGIC   dev:
# MAGIC     mode: development
# MAGIC     default: true
# MAGIC   prod:
# MAGIC     mode: production
# MAGIC ```
# MAGIC On your computer, with the Databricks CLI:
# MAGIC ```bash
# MAGIC databricks auth login --host https://<your-workspace-url>
# MAGIC databricks bundle validate
# MAGIC databricks bundle deploy -t dev
# MAGIC databricks bundle run daily_orders -t dev
# MAGIC ```
# MAGIC Put `validate` and `deploy -t prod` in CI, and nobody edits production by hand again.

# COMMAND ----------

# MAGIC %md
# MAGIC ## 4. Capstone: messy data in, trusted answer out
# MAGIC Raw order lines arrive with three problems: **duplicate** lines, **negative** amounts (refund errors) and **missing country**.
# MAGIC
# MAGIC **Your task:** build `capstone_gold` with columns `country, orders, revenue`:
# MAGIC * one row per country; drop lines with no country or a negative amount;
# MAGIC * count each `line_id` once; `revenue` rounded to 2 decimals.
# MAGIC
# MAGIC Write it yourself in the empty cell first. The solution is in the cell after it.

# COMMAND ----------

raw = spark.range(10_000).select(
    F.col("id").alias("line_id"),
    F.element_at(F.array(*[F.lit(c) for c in ["VN", "SG", "IN", "FR"]]), (F.col("id") % 4 + 1).cast("int")).alias("country"),
    F.round(F.col("id") % 100 + 0.5, 2).alias("amount"))
raw = (raw.unionByName(raw.limit(500))                                                    # duplicates
          .unionByName(spark.range(10_000, 10_050).select(F.col("id").alias("line_id"), F.lit(None).cast("string").alias("country"), F.lit(9.9).alias("amount")))
          .unionByName(spark.range(10_050, 10_080).select(F.col("id").alias("line_id"), F.lit("VN").alias("country"), F.lit(-20.0).alias("amount"))))
raw.write.mode("overwrite").saveAsTable("capstone_raw")
print("Raw lines:", spark.table("capstone_raw").count())

# COMMAND ----------

# Your turn: create capstone_gold from capstone_raw here.


# COMMAND ----------

# MAGIC %sql
# MAGIC -- Solution
# MAGIC CREATE OR REPLACE TABLE capstone_gold AS
# MAGIC SELECT country, count(*) AS orders, round(sum(amount), 2) AS revenue
# MAGIC FROM (SELECT DISTINCT line_id, country, amount FROM capstone_raw)
# MAGIC WHERE country IS NOT NULL AND amount >= 0
# MAGIC GROUP BY country;
# MAGIC SELECT * FROM capstone_gold ORDER BY country;

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself: production-style data tests
# MAGIC These are the checks you would run in a job after every load. A failed check stops bad data from reaching dashboards.

# COMMAND ----------

gold = spark.table("capstone_gold")
checks = {
    "one row per country": gold.count() == gold.select("country").distinct().count() == 4,
    "no missing countries": gold.filter("country IS NULL").count() == 0,
    "every line counted once": gold.agg(F.sum("orders")).first()[0] == 10_000,
    "revenue is right": abs(gold.agg(F.sum("revenue")).first()[0] - 500_000.0) < 0.01,
    "skew fixed by salting": salted_share < 0.25,
}
for name, ok in checks.items():
    print("✅" if ok else "❌", name)
assert all(checks.values()), "Some checks failed: compare your query with the solution"
print("Passed: you built, tuned and tested a small lakehouse. Well done!")

# COMMAND ----------

# MAGIC %md
# MAGIC ## Clean up (optional)
# MAGIC Every lab wrote into `workspace.dbx_labs`. When you've finished all seven, remove everything in one go:
# MAGIC ```sql
# MAGIC DROP SCHEMA workspace.dbx_labs CASCADE
# MAGIC ```
# MAGIC **First principle:** production is not a place, it is a habit: automate the deploy, and test the data every run.
