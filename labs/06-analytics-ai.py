# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 6 · Analytics and AI: SQL, MLflow and retrieval
# MAGIC Course: **Databricks from first principles** · Module: Analytics and AI · About 25 minutes
# MAGIC
# MAGIC **What you'll do for real:**
# MAGIC 1. Answer a business question with SQL window functions, then turn it into a chart.
# MAGIC 2. Train a tiny model and track it with **MLflow**; register it in Unity Catalog.
# MAGIC 3. Build retrieval (the "R" in RAG) from scratch: text → vectors → nearest neighbours.

# COMMAND ----------

# MAGIC %pip install -q scikit-learn mlflow

# COMMAND ----------

# LAB: databricks-only  (restart Python so the libraries installed above load)
dbutils.library.restartPython()

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. SQL analytics
# MAGIC Monthly sales per store. **Question:** which store is #1 each month, and how far ahead of #2?

# COMMAND ----------

from pyspark.sql import functions as F
(spark.range(20_000)
   .select((F.col("id") % 6 + 1).cast("int").alias("month"),
           F.concat(F.lit("store_"), (F.col("id") % 5).cast("string")).alias("store"),
           (F.rand(3) * 50 + (F.col("id") % 5) * 2).alias("amount"))
   .write.mode("overwrite").saveAsTable("store_sales"))

# COMMAND ----------

# MAGIC %sql
# MAGIC WITH monthly AS (
# MAGIC   SELECT month, store, round(sum(amount), 0) AS revenue FROM store_sales GROUP BY month, store
# MAGIC ), ranked AS (
# MAGIC   SELECT *, rank() OVER (PARTITION BY month ORDER BY revenue DESC) AS rnk,
# MAGIC             revenue - lead(revenue) OVER (PARTITION BY month ORDER BY revenue DESC) AS lead_over_next
# MAGIC   FROM monthly
# MAGIC )
# MAGIC SELECT month, store, revenue, lead_over_next FROM ranked WHERE rnk = 1 ORDER BY month;

# COMMAND ----------

# MAGIC %md
# MAGIC On Databricks, click **+** above the result → **Visualization** → *Bar*, to chart it. To share it, open **SQL Editor** and build an **AI/BI dashboard** from the same query.

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. MLflow: every experiment remembered
# MAGIC We predict an order's delivery time from its distance. MLflow records the parameters, the score and the model file, so any run can be compared, reproduced or deployed.
# MAGIC
# MAGIC **Predict:** will a 3-feature model beat a 1-feature model?

# COMMAND ----------

import mlflow, numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
n = 2000
km = rng.uniform(1, 30, n); rain = rng.integers(0, 2, n); rush = rng.integers(0, 2, n)
minutes = 10 + 2.5 * km + 8 * rain + 12 * rush + rng.normal(0, 3, n)
X = np.column_stack([km, rain, rush])
X_train, X_test, y_train, y_test = train_test_split(X, minutes, random_state=0)

runs = {}
for features in ([0], [0, 1, 2]):
    with mlflow.start_run(run_name=f"{len(features)}-features") as run:
        model = LinearRegression().fit(X_train[:, features], y_train)
        mae = mean_absolute_error(y_test, model.predict(X_test[:, features]))
        mlflow.log_param("features", len(features))
        mlflow.log_metric("mae_minutes", mae)
        mlflow.sklearn.log_model(model, name="model", input_example=X_train[:3, features])
        runs[len(features)] = (run.info.run_id, mae)
        print(f"{len(features)} feature(s): off by {mae:.1f} minutes on average")

# COMMAND ----------

# MAGIC %md
# MAGIC Open the **Experiments** icon on the right of the notebook to compare both runs side by side.
# MAGIC Now register the better one in Unity Catalog. Registered models get versions, aliases and grants, like tables.

# COMMAND ----------

# LAB: databricks-only
mlflow.set_registry_uri("databricks-uc")
best_run = min(runs.values(), key=lambda r: r[1])[0]
mv = mlflow.register_model(f"runs:/{best_run}/model", f"{CATALOG}.{SCHEMA}.delivery_time")
mlflow.MlflowClient().set_registered_model_alias(f"{CATALOG}.{SCHEMA}.delivery_time", "champion", mv.version)
print("Registered version", mv.version, "as @champion")

# COMMAND ----------

# MAGIC %md
# MAGIC **Serving it:** in **Serving**, an endpoint can load `models:/workspace.dbx_labs.delivery_time@champion` and answer HTTP requests. Free Edition limits serving, so check its quotas; the idea is the same everywhere.

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Retrieval from scratch
# MAGIC RAG = find the most relevant documents, then give them to an LLM with the question.
# MAGIC "Relevant" = close in vector space. Real systems use a learned embedding model; here we use word counts so you can see every number.

# COMMAND ----------

import re
docs = [
    "Auto Loader ingests new files incrementally from cloud storage",
    "Delta Lake keeps a transaction log so tables support time travel",
    "Unity Catalog grants control who can read a table",
    "Photon is a vectorized engine that speeds up SQL queries",
    "MLflow tracks experiments, parameters and models",
]
words = lambda s: re.findall(r"[a-z]+", s.lower())
vocab = sorted({w for d in docs for w in words(d)})

def embed(text):
    v = np.array([words(text).count(w) for w in vocab], dtype=float)
    return v / (np.linalg.norm(v) or 1)

index = np.stack([embed(d) for d in docs])          # one row per document: our "vector index"

def search(question, k=2):
    scores = index @ embed(question)                 # cosine similarity (vectors are normalised)
    best = np.argsort(-scores)[:k]
    return [(docs[i], round(float(scores[i]), 2)) for i in best]

for hit in search("time travel"):
    print(hit)

# COMMAND ----------

# MAGIC %md
# MAGIC **Predict:** now ask the same thing in plain words: *"how do I go back in time on a table?"* Which document wins?

# COMMAND ----------

for hit in search("how do I go back in time on a table?"):
    print(hit)

# COMMAND ----------

# MAGIC %md
# MAGIC The wrong one can win: shared filler words like "table" and "a" outweigh the meaning. Word counts don't understand language.
# MAGIC That is why real systems use *learned* embeddings, which place "go back in time" near "time travel" and "who may read" near "grants".
# MAGIC
# MAGIC Retrieval is half of RAG. The other half: paste the best documents into the prompt.

# COMMAND ----------

question = "who can read my table"
context = "\n".join(d for d, _ in search(question))
prompt = f"Answer using only this context:\n{context}\n\nQuestion: {question}"
print(prompt)

# COMMAND ----------

# MAGIC %md
# MAGIC On Databricks, **AI Search** (was Vector Search) does the same at scale: it embeds a Delta table, keeps the index in sync, and returns neighbours in milliseconds.

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself

# COMMAND ----------

assert runs[3][1] < runs[1][1], "More useful features should give a lower error"
assert search("who can read my table")[0][0].startswith("Unity Catalog")
assert search("time travel")[0][0].startswith("Delta Lake")
print("Passed: SQL, tracked models and retrieval.")

# COMMAND ----------

# MAGIC %md
# MAGIC **First principle:** a model is just another asset. Track it, version it and govern it like a table.
