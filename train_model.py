
from pathlib import Path
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "dataset"
MODEL_DIR = BASE_DIR / "model"

MODEL_DIR.mkdir(exist_ok=True)

DATASETS = {
    "Diabetes_012": {
        "file": "diabetes_012_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_012"
    },
    "Binary_50_50": {
        "file": "diabetes_binary_5050split_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary"
    },
    "Binary_Full": {
        "file": "diabetes_binary_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary"
    }
}

results = []

for name, config in DATASETS.items():

    print(f"\nTraining {name}...")

    file_path = DATA_DIR / config["file"]

    if not file_path.exists():
        raise FileNotFoundError(f"Missing dataset: {file_path}")

    df = pd.read_csv(file_path)

    target = config["target"]

    X = df.drop(columns=[target])
    y = df[target]

    features = list(X.columns)

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=42,
        stratify=y
    )

    model = Pipeline([
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            solver="lbfgs",
            random_state=42
        ))
    ])

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    accuracy = accuracy_score(y_test, predictions)
    precision = precision_score(
        y_test, predictions, average="macro", zero_division=0
    )
    recall = recall_score(
        y_test, predictions, average="macro", zero_division=0
    )
    f1 = f1_score(
        y_test, predictions, average="macro", zero_division=0
    )

    model_filename = f"{name}_model.pkl"
    feature_filename = f"{name}_features.pkl"

    joblib.dump(model, MODEL_DIR / model_filename)
    joblib.dump(features, MODEL_DIR / feature_filename)

    results.append({
        "Dataset": name,
        "Records": len(df),
        "Features": len(features),
        "Accuracy": round(accuracy * 100, 2),
        "Precision": round(precision * 100, 2),
        "Recall": round(recall * 100, 2),
        "F1 Score": round(f1 * 100, 2)
    })

    print(f"Accuracy: {accuracy * 100:.2f}%")
    print(f"Precision: {precision * 100:.2f}%")
    print(f"Recall: {recall * 100:.2f}%")
    print(f"F1 Score: {f1 * 100:.2f}%")

    print(classification_report(
        y_test,
        predictions,
        zero_division=0
    ))

comparison = pd.DataFrame(results)

comparison.to_csv(
    MODEL_DIR / "model_evaluation.csv",
    index=False
)

print("\nAll three models trained successfully.")
print(comparison.to_string(index=False))
print("\nSaved models inside:", MODEL_DIR)
