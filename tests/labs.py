"""Run the lab notebooks on local Spark + Delta, so a broken lab fails the self-test.

Usage:  python tests/labs.py [labs/02-storage-delta.py ...]
Needs:  pip install -r tests/requirements-labs.txt  (and Java 17+)

Cells that only work on Databricks (Unity Catalog volumes, grants, Auto Loader
extras, model registry) carry the marker `LAB: databricks-only` and are skipped
here. Everything else runs exactly as written, with three local stand-ins:
the catalog is spark_catalog, file paths go to a temp folder, and Auto Loader
("cloudFiles") is read with the plain JSON file source.
"""
import os, re, sys, time, glob, shutil, tempfile, traceback

MARK = "LAB: databricks-only"


def cells(path):
    src = open(path, encoding="utf-8").read()
    assert src.startswith("# Databricks notebook source"), f"{path}: not a Databricks source notebook"
    for raw in src.split("# COMMAND ----------")[0:]:
        body = raw.replace("# Databricks notebook source", "").strip("\n")
        if not body.strip():
            continue
        lines = body.split("\n")
        if all(l.startswith("# MAGIC") for l in lines if l.strip()):
            text = "\n".join(re.sub(r"^# MAGIC ?", "", l) for l in lines)
            kind = text.split(None, 1)[0]
            yield kind, text[len(kind):].strip()
        else:
            yield "py", body


def sql_statements(text):
    text = "\n".join(l for l in text.split("\n") if not l.strip().startswith("--") or MARK in l)
    return [s.strip() for s in re.split(r";\s*(?:\n|$)", text) if s.strip()]


def session(tmp):
    from pyspark.sql import SparkSession
    from delta import configure_spark_with_delta_pip
    b = (SparkSession.builder.master("local[4]").appName("labs")
         .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
         .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
         .config("spark.sql.warehouse.dir", os.path.join(tmp, "warehouse"))
         .config("spark.sql.sources.default", "delta")          # Databricks default table format
         .config("spark.sql.streaming.schemaInference", "true")  # stand-in for Auto Loader inference
         .config("spark.sql.shuffle.partitions", "8")
         .config("spark.ui.enabled", "false")
         .config("spark.ui.showConsoleProgress", "false")
         .config("spark.driver.extraJavaOptions", f"-Dderby.system.home={tmp}"))
    return configure_spark_with_delta_pip(b).getOrCreate()


def localize(code, tmp):
    code = re.sub(r'^CATALOG = .*$', 'CATALOG = "spark_catalog"', code, flags=re.M)
    code = re.sub(r'^BASE = .*$', f'BASE = {os.path.join(tmp, "files")!r}', code, flags=re.M)
    code = code.replace('.format("cloudFiles")', '.format("json")')
    return code


def run(path, spark, tmp):
    from pyspark.sql import functions as F
    shown = []
    g = {"spark": spark, "F": F, "__name__": "__lab__",
         "display": lambda df, *a, **k: (shown.append(df), df.show(5, truncate=False) if hasattr(df, "show") else print(df))}
    ran = skipped = 0
    for i, (kind, body) in enumerate(cells(path)):
        if kind in ("%md", "%pip"):
            continue
        if MARK in body:
            skipped += 1
            continue
        try:
            if kind == "%sql":
                for stmt in sql_statements(body):
                    spark.sql(localize(stmt, tmp)).show(5, truncate=False)
            elif kind == "py":
                exec(compile(localize(body, tmp), f"{path}#cell{i}", "exec"), g)
            else:
                raise ValueError(f"unknown cell kind {kind}")
            ran += 1
        except Exception:
            print(f"\nFAIL {path} cell {i} ({kind}):\n{body[:600]}\n")
            traceback.print_exc()
            return False, ran, skipped
    return True, ran, skipped


def main():
    paths = [os.path.abspath(p) for p in sys.argv[1:]] or sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "labs", "*.py")))
    tmp = tempfile.mkdtemp(prefix="labs-")
    os.chdir(tmp)
    os.environ.setdefault("MLFLOW_TRACKING_URI", "file:" + os.path.join(tmp, "mlruns"))  # local stand-in for the workspace tracker
    os.environ.setdefault("MLFLOW_ALLOW_FILE_STORE", "true")
    os.environ.setdefault("MLFLOW_DISABLE_TELEMETRY", "true")
    os.environ.setdefault("DO_NOT_TRACK", "true")
    for attempt in range(1, 4):                     # the Delta jar comes from Maven Central, which can hiccup
        try:
            spark = session(tmp)
            break
        except Exception as e:
            if attempt == 3:
                raise
            print(f"Spark did not start (attempt {attempt}): {str(e)[:120]}. Retrying in {20 * attempt} s")
            time.sleep(20 * attempt)
    spark.sparkContext.setLogLevel("ERROR")
    results = []
    for p in paths:
        ok, ran, skipped = run(p, spark, tmp)
        results.append((os.path.basename(p), ok, ran, skipped))
        spark.sql("DROP SCHEMA IF EXISTS spark_catalog.dbx_labs CASCADE")
        shutil.rmtree(os.path.join(tmp, "files"), ignore_errors=True)
    print("\nLab results")
    for name, ok, ran, skipped in results:
        print(f"  {'PASS' if ok else 'FAIL'}  {name}: {ran} cells ran, {skipped} Databricks-only cells skipped")
    spark.stop()
    sys.exit(0 if all(r[1] for r in results) else 1)


if __name__ == "__main__":
    main()
