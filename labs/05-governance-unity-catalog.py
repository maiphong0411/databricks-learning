# Databricks notebook source
# MAGIC %md
# MAGIC # Lab 5 · Governance: Unity Catalog hands-on
# MAGIC Course: **Databricks from first principles** · Module: Governance · About 20 minutes
# MAGIC
# MAGIC **What you'll do for real:**
# MAGIC 1. Find your table in the `catalog.schema.table` tree and ask the catalog about it.
# MAGIC 2. **Grant** access and read it back.
# MAGIC 3. Hide data with a **column mask** and a **row filter**: rules that travel with the table.
# MAGIC 4. Store raw files in a **volume** and query them.
# MAGIC 5. See **lineage** drawn for you.
# MAGIC
# MAGIC Most cells here need Unity Catalog, so they only run on Databricks (Free Edition has it).

# COMMAND ----------

CATALOG = "workspace"
SCHEMA = "dbx_labs"
spark.sql(f"CREATE SCHEMA IF NOT EXISTS {CATALOG}.{SCHEMA}")
spark.sql(f"USE {CATALOG}.{SCHEMA}")

# COMMAND ----------

# MAGIC %sql
# MAGIC CREATE OR REPLACE TABLE customers_pii AS
# MAGIC SELECT * FROM VALUES
# MAGIC   (1, 'An',   'an@example.com',   'VN', 120.0),
# MAGIC   (2, 'Binh', 'binh@example.com', 'VN',  80.5),
# MAGIC   (3, 'Cara', 'cara@example.com', 'SG', 300.0),
# MAGIC   (4, 'Dev',  'dev@example.com',  'IN',  45.0)
# MAGIC AS t(id, name, email, country, spend);
# MAGIC SELECT current_catalog(), current_schema();

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. The catalog knows everything
# MAGIC Every catalog has an `information_schema`: tables *about* your tables. **Predict:** which tables will it list for `dbx_labs`?

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC SELECT table_name, table_type, data_source_format, created_by
# MAGIC FROM information_schema.tables
# MAGIC WHERE table_schema = 'dbx_labs'
# MAGIC ORDER BY table_name;

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Grants: who can do what
# MAGIC Privileges are granted on securables (catalog → schema → table) to principals (users, groups). Reading needs `USE CATALOG` + `USE SCHEMA` + `SELECT`.

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC GRANT SELECT ON TABLE customers_pii TO `account users`;
# MAGIC SHOW GRANTS ON TABLE customers_pii;

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC REVOKE SELECT ON TABLE customers_pii FROM `account users`;

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Column masks and row filters
# MAGIC A mask is a SQL function Unity Catalog applies every time anyone reads the column, from any tool.
# MAGIC Here we mask for everyone except members of `admins`. **Predict:** will *you* see the full email?

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC CREATE OR REPLACE FUNCTION mask_email(email STRING)
# MAGIC   RETURN CASE WHEN is_account_group_member('admins') THEN email
# MAGIC               ELSE concat('***@', split(email, '@')[1]) END;
# MAGIC ALTER TABLE customers_pii ALTER COLUMN email SET MASK mask_email;
# MAGIC SELECT id, name, email FROM customers_pii;

# COMMAND ----------

# MAGIC %md
# MAGIC A row filter returns `true` for rows the reader may see. This one shows only Vietnamese customers.

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC CREATE OR REPLACE FUNCTION only_vn(country STRING) RETURN country = 'VN';
# MAGIC ALTER TABLE customers_pii SET ROW FILTER only_vn ON (country);
# MAGIC SELECT * FROM customers_pii;

# COMMAND ----------

# LAB: databricks-only
visible = spark.table("customers_pii").count()
print("Rows you can see:", visible)
assert visible == 2, "Only the two VN rows pass the filter"
spark.sql("ALTER TABLE customers_pii DROP ROW FILTER")
spark.sql("ALTER TABLE customers_pii ALTER COLUMN email DROP MASK")
print("Filter and mask removed: all", spark.table("customers_pii").count(), "rows visible again")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 4. Volumes: governed files
# MAGIC Tables hold rows; **volumes** hold files (CSV, images, PDFs) with the same grants. Paths look like `/Volumes/catalog/schema/volume/...`.

# COMMAND ----------

# LAB: databricks-only
spark.sql("CREATE VOLUME IF NOT EXISTS raw_files")
path = f"/Volumes/{CATALOG}/{SCHEMA}/raw_files/countries.csv"
dbutils.fs.put(path, "country,region\nVN,Asia\nSG,Asia\nIN,Asia\nFR,Europe\n", overwrite=True)
display(dbutils.fs.ls(f"/Volumes/{CATALOG}/{SCHEMA}/raw_files/"))
display(spark.sql(f"SELECT * FROM read_files('{path}', format => 'csv', header => true)"))

# COMMAND ----------

# MAGIC %md
# MAGIC ## 5. Lineage, drawn for you
# MAGIC Build a table from two sources. Then open **Catalog → workspace → dbx_labs → spend_by_region → Lineage**: Unity Catalog recorded the arrows from the queries themselves.

# COMMAND ----------

# MAGIC %sql
# MAGIC -- LAB: databricks-only
# MAGIC CREATE OR REPLACE TABLE spend_by_region AS
# MAGIC SELECT r.region, round(sum(c.spend), 2) AS spend
# MAGIC FROM customers_pii c
# MAGIC JOIN read_files('/Volumes/workspace/dbx_labs/raw_files/countries.csv', format => 'csv', header => true) r
# MAGIC   ON c.country = r.country
# MAGIC GROUP BY r.region;
# MAGIC SELECT * FROM spend_by_region;

# COMMAND ----------

# MAGIC %md
# MAGIC ## ✅ Check yourself

# COMMAND ----------

assert spark.table("customers_pii").count() == 4
assert {r["country"] for r in spark.table("customers_pii").collect()} == {"VN", "SG", "IN"}
print("Passed: the table is in place. On Databricks, the mask, filter, volume and lineage cells above ran too.")

# COMMAND ----------

# MAGIC %md
# MAGIC **First principle:** put the rules on the data, not on each tool. Then every path to the data obeys them.
