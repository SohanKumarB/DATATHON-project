
import os
import re
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# ==========================================
# 1. DATASET CONFIGURATION
# ==========================================

DATASETS = {
    "Diabetes 012": {
        "path": "dataset/diabetes_012_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_012"
    },
    "Binary 50/50": {
        "path": "dataset/diabetes_binary_5050split_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary"
    },
    "Binary Full": {
        "path": "dataset/diabetes_binary_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary"
    }
}

# ==========================================
# 2. OUTPUT DIRECTORY
# ==========================================

OUTPUT_DIR = "analysis_results"
CHART_DIR = os.path.join(OUTPUT_DIR, "charts")

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(CHART_DIR, exist_ok=True)

sns.set_theme(style="whitegrid")

# Safe filenames for Windows
def safe_filename(name):
    return re.sub(r'[<>:"/\\|?*]', '_', name.replace(" ", "_"))

# ==========================================
# 3. LOAD AND ANALYSE DATASETS
# ==========================================

comparison = []
loaded_datasets = {}

print("\n====================================")
print("MULTI-DATASET HEALTHCARE ANALYSIS")
print("====================================")

for name, config in DATASETS.items():

    print(f"\n========== {name} ==========")

    path = config["path"]
    target = config["target"]

    # Check file existence
    if not os.path.exists(path):
        print("ERROR: Dataset not found:", path)
        continue

    # Load dataset
    df = pd.read_csv(path)
    loaded_datasets[name] = df

    # Validate target
    if target not in df.columns:
        print("ERROR: Target column missing:", target)
        continue

    # Dataset information
    print("\nDataset Shape:", df.shape)
    print("Target Column:", target)
    print("Total Features:", len(df.columns) - 1)

    print("\nColumn Names:")
    print(df.columns.tolist())

    # Missing values
    missing = int(df.isnull().sum().sum())

    print("\nMissing Values:", missing)

    # Duplicate records
    duplicates = int(df.duplicated().sum())

    print("Duplicate Records:", duplicates)

    # Target distribution
    distribution = df[target].value_counts().sort_index()

    print("\nTarget Distribution:")
    print(distribution)

    # Target percentages
    percentages = (
        df[target].value_counts(normalize=True)
        .sort_index() * 100
    )

    print("\nTarget Percentages:")
    print(percentages.round(2))

    # Descriptive statistics
    print("\nDescriptive Statistics:")
    print(df.describe().round(2))

    # Safe filename
    filename = safe_filename(name)

    # Save statistics
    df.describe().round(2).to_csv(
        os.path.join(OUTPUT_DIR, f"{filename}_statistics.csv")
    )

    # Save target distribution
    distribution.to_csv(
        os.path.join(OUTPUT_DIR, f"{filename}_distribution.csv")
    )

    # Save percentage distribution
    percentages.to_csv(
        os.path.join(OUTPUT_DIR, f"{filename}_percentages.csv")
    )

    # Comparison information
    comparison.append({
        "Dataset": name,
        "Records": len(df),
        "Features": len(df.columns) - 1,
        "Target": target,
        "Missing Values": missing,
        "Duplicate Records": duplicates,
        "Target Classes": df[target].nunique()
    })

    # ======================================
    # 4. TARGET DISTRIBUTION CHART
    # ======================================

    plt.figure(figsize=(7, 5))

    sns.countplot(
        data=df,
        x=target,
        hue=target,
        palette="Set2",
        legend=False
    )

    plt.title(f"{name} - Target Distribution")
    plt.xlabel("Target Class")
    plt.ylabel("Number of Records")
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, f"{filename}_target.png")
    )
    plt.close()

    # ======================================
    # 5. BMI DISTRIBUTION CHART
    # ======================================

    plt.figure(figsize=(8, 5))

    sns.histplot(
        data=df,
        x="BMI",
        hue=target,
        bins=30,
        element="step"
    )

    plt.title(f"{name} - BMI Distribution")
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, f"{filename}_bmi.png")
    )
    plt.close()

    # ======================================
    # 6. BLOOD PRESSURE ANALYSIS
    # ======================================

    bp = df.groupby("HighBP")[target].mean()

    plt.figure(figsize=(7, 5))

    bp.plot(
        kind="bar",
        color=["#3498db", "#e67e22"]
    )

    plt.title(f"{name} - Target Average by High BP")
    plt.xlabel("High Blood Pressure (0/1)")
    plt.ylabel("Average Target Value")
    plt.xticks(rotation=0)
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, f"{filename}_blood_pressure.png")
    )
    plt.close()

    # ======================================
    # 7. HIGH CHOLESTEROL ANALYSIS
    # ======================================

    chol = df.groupby("HighChol")[target].mean()

    plt.figure(figsize=(7, 5))

    chol.plot(
        kind="bar",
        color=["#16a085", "#e67e22"]
    )

    plt.title(f"{name} - Target Average by Cholesterol")
    plt.xlabel("High Cholesterol (0/1)")
    plt.ylabel("Average Target Value")
    plt.xticks(rotation=0)
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, f"{filename}_cholesterol.png")
    )
    plt.close()

# ==========================================
# 8. DATASET COMPARISON
# ==========================================

print("\n====================================")
print("DATASET COMPARISON")
print("====================================")

comparison_df = pd.DataFrame(comparison)

if not comparison_df.empty:

    print(comparison_df.to_string(index=False))

    comparison_df.to_csv(
        os.path.join(OUTPUT_DIR, "dataset_comparison.csv"),
        index=False
    )

    # Record count comparison
    plt.figure(figsize=(9, 5))

    sns.barplot(
        data=comparison_df,
        x="Dataset",
        y="Records",
        hue="Dataset",
        palette="viridis",
        legend=False
    )

    plt.title("Comparison of Dataset Record Counts")
    plt.xlabel("Dataset")
    plt.ylabel("Number of Records")
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, "dataset_comparison.png")
    )
    plt.close()

    # Feature count comparison
    plt.figure(figsize=(9, 5))

    sns.barplot(
        data=comparison_df,
        x="Dataset",
        y="Features",
        hue="Dataset",
        palette="Set2",
        legend=False
    )

    plt.title("Comparison of Dataset Features")
    plt.xlabel("Dataset")
    plt.ylabel("Number of Features")
    plt.tight_layout()

    plt.savefig(
        os.path.join(CHART_DIR, "feature_comparison.png")
    )
    plt.close()

# ==========================================
# 9. FINAL SUMMARY
# ==========================================

print("\n====================================")
print("FINAL ANALYSIS SUMMARY")
print("====================================")

print("Successfully Loaded Datasets:", len(loaded_datasets))

print("\nGenerated Files:")
print("Dataset comparison:", os.path.join(OUTPUT_DIR, "dataset_comparison.csv"))
print("Individual statistics:", OUTPUT_DIR)
print("Charts:", CHART_DIR)

print("\nALL THREE DATASET ANALYSIS COMPLETED!")
