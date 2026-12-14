# Sources checked (December 2026)

Lessons were checked against current official documentation. Product names changed several times in 2025–2026; the course uses the current names and mentions the old ones.

| Topic | What we confirmed | Source |
|---|---|---|
| Product renames | Lakeflow Jobs (was Workflows/Jobs); Model Serving (was Mosaic AI Model Serving); AI Search (was Vector Search) | [Product name changes](https://docs.databricks.com/aws/en/resources/product-name-changes) |
| Pipelines | Lakeflow Spark Declarative Pipelines, formerly Delta Live Tables; built on Apache Spark Declarative Pipelines; AUTO CDC, expectations | [What are Lakeflow pipelines?](https://learn.microsoft.com/en-us/azure/databricks/ldp/concepts/), [SDP concepts](https://docs.databricks.com/aws/en/ldp/concepts/spark-declarative-pipelines) |
| Bundles | Databricks Asset Bundles renamed Declarative Automation Bundles (March 2026) | [Bundles release notes](https://docs.databricks.com/aws/en/release-notes/dev-tools/bundles), [Bundles FAQ](https://docs.databricks.com/aws/en/dev-tools/bundles/faqs) |
| Liquid clustering | Replaces partitioning and ZORDER; CLUSTER BY AUTO needs predictive optimization; deletion vectors on by default | [Liquid clustering](https://docs.databricks.com/tables/clustering) |
| Auto Loader | Directory listing is default; file events recommended for most workloads; schema location; addNewColumns default; `_rescued_data` | [Auto Loader FAQ](https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/faq.md), [Best practices](https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/best-practices) |
| Unity Catalog storage | Managed vs external tables and volumes; storage credentials and external locations | [Managed tables](https://docs.databricks.com/tables/managed), [Managed vs external](https://learn.microsoft.com/azure/databricks/data-governance/unity-catalog/managed-versus-external) |
| Serverless pricing | Serverless jobs and pipelines priced in DBUs with SKU multipliers | [Serverless DBU consumption](https://docs.databricks.com/gcp/resources/pricing) |
| Free Edition | Serverless-only, quota-limited, not for commercial use | [Free Edition limitations](https://docs.databricks.com/aws/en/getting-started/free-edition-limitations) |
| Exam (for the paid track) | Data Engineer Associate guide updated 2026; includes Unity Catalog and Lakeflow pipelines | [Exam guide (Aug 2026)](https://www.databricks.com/sites/default/files/2026-10/Databricks-Certified-Data-Engineer-Associate-Exam-Guide-August-2026.pdf) |

Numbers marked "illustrative" in lessons (speeds, prices, file sizes) are teaching examples, not measurements.
