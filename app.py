
from flask import Flask, render_template, request, jsonify, send_file
from pathlib import Path
from datetime import datetime
import pandas as pd
import joblib
import io

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
)
from reportlab.lib.styles import getSampleStyleSheet

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "dataset"
MODEL_DIR = BASE_DIR / "model"

DATASETS = {
    "diabetes_012": {
        "name": "Diabetes 012",
        "eval_name": "Diabetes_012",
        "file": "diabetes_012_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_012",
        "model": "Diabetes_012_model.pkl",
        "features": "Diabetes_012_features.pkl",
        "description": "Three-class BRFSS 2015 dataset distinguishing No Diabetes (0), Prediabetes (1), and Diabetes (2).",
        "labels": {
            0: "No Diabetes",
            1: "Prediabetes",
            2: "Diabetes"
        }
    },
    "binary_5050": {
        "name": "Binary 50/50",
        "eval_name": "Binary_50_50",
        "file": "diabetes_binary_5050split_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary",
        "model": "Binary_50_50_model.pkl",
        "features": "Binary_50_50_features.pkl",
        "description": "Balanced 50/50 binary dataset comparing No Diabetes (0) vs. Prediabetes/Diabetes (1).",
        "labels": {
            0: "No Diabetes",
            1: "Diabetes"
        }
    },
    "binary_full": {
        "name": "Binary Full",
        "eval_name": "Binary_Full",
        "file": "diabetes_binary_health_indicators_BRFSS2015.csv",
        "target": "Diabetes_binary",
        "model": "Binary_Full_model.pkl",
        "features": "Binary_Full_features.pkl",
        "description": "Full imbalanced binary BRFSS 2015 dataset reflecting real survey class prevalence.",
        "labels": {
            0: "No Diabetes",
            1: "Diabetes"
        }
    }
}

_DATASET_CACHE = {}


def read_dataset(key):
    if key in _DATASET_CACHE:
        return _DATASET_CACHE[key]

    config = DATASETS[key]
    path = DATA_DIR / config["file"]

    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")

    df = pd.read_csv(path)
    _DATASET_CACHE[key] = df
    return df


def get_summary(key):
    config = DATASETS[key]
    df = read_dataset(key)
    target = config["target"]

    counts = df[target].value_counts().sort_index()
    total = len(df)

    distribution = []

    for class_id, count in counts.items():
        class_id = int(class_id)
        count = int(count)

        distribution.append({
            "class": class_id,
            "label": config["labels"].get(class_id, str(class_id)),
            "count": count,
            "percentage": round(count / total * 100, 2)
        })

    summary = {
        "name": config["name"],
        "records": int(len(df)),
        "columns": int(len(df.columns)),
        "features": int(len(df.columns) - 1),
        "missing_values": int(df.isna().sum().sum()),
        "duplicates": int(df.duplicated().sum()),
        "distribution": distribution
    }

    chart = {
        "data": [{
            "type": "bar",
            "x": [x["label"] for x in distribution],
            "y": [x["count"] for x in distribution],
            "text": [x["count"] for x in distribution],
            "textposition": "auto",
            "marker": {"color": "#176b55"}
        }],
        "layout": {
            "title": config["name"] + " - Class Distribution",
            "xaxis": {"title": "Diabetes Category"},
            "yaxis": {"title": "Number of Records"},
            "paper_bgcolor": "#ffffff",
            "plot_bgcolor": "#ffffff",
            "font": {"color": "#18352e"},
            "margin": {"t": 65, "b": 65, "l": 55, "r": 25}
        }
    }

    return summary, chart


_INSIGHTS_CACHE = {}


def get_dataset_insights(key):
    if key in _INSIGHTS_CACHE:
        return _INSIGHTS_CACHE[key]

    config = DATASETS[key]
    df = read_dataset(key)
    target = config["target"]
    summary, dist_chart = get_summary(key)
    summary["description"] = config["description"]
    summary["unique_records"] = int(summary["records"] - summary["duplicates"])

    # Mean BMI per class
    bmi_by_class = []
    for class_id, avg_bmi in df.groupby(target)["BMI"].mean().sort_index().items():
        cid = int(class_id)
        bmi_by_class.append({
            "label": config["labels"].get(cid, str(cid)),
            "mean_bmi": round(float(avg_bmi), 2)
        })

    # Positive (diabetes/prediabetes) rate across key binary indicators
    positive_mask = (df[target] > 0).astype(float)
    indicator_specs = [
        ("HighBP", "High Blood Pressure"),
        ("HighChol", "High Cholesterol"),
        ("PhysActivity", "Physical Activity"),
        ("DiffWalk", "Difficulty Walking"),
        ("Smoker", "Smoker")
    ]
    indicators = []
    for col, label in indicator_specs:
        if col in df.columns:
            rate_0 = round(float(positive_mask[df[col] == 0].mean() * 100), 1)
            rate_1 = round(float(positive_mask[df[col] == 1].mean() * 100), 1)
            indicators.append({
                "feature": col,
                "label": label,
                "no_rate": rate_0,
                "yes_rate": rate_1
            })

    indicator_chart = {
        "data": [
            {
                "type": "bar",
                "name": "No (0)",
                "x": [item["label"] for item in indicators],
                "y": [item["no_rate"] for item in indicators],
                "marker": {"color": "#94c5b5"}
            },
            {
                "type": "bar",
                "name": "Yes (1)",
                "x": [item["label"] for item in indicators],
                "y": [item["yes_rate"] for item in indicators],
                "marker": {"color": "#176b55"}
            }
        ],
        "layout": {
            "title": config["name"] + " - Diabetes Rate (%) by Health Indicator",
            "barmode": "group",
            "xaxis": {"title": "Health Indicator"},
            "yaxis": {"title": "Positive Target Rate (%)", "range": [0, 100]},
            "paper_bgcolor": "#ffffff",
            "plot_bgcolor": "#ffffff",
            "font": {"color": "#18352e"},
            "margin": {"t": 60, "b": 70, "l": 55, "r": 20}
        }
    }

    eval_metrics = None
    eval_path = MODEL_DIR / "model_evaluation.csv"
    if eval_path.exists():
        eval_df = pd.read_csv(eval_path)
        matched = eval_df[eval_df["Dataset"] == config["eval_name"]]
        if not matched.empty:
            eval_metrics = matched.iloc[0].to_dict()

    payload = {
        "key": key,
        "summary": summary,
        "bmi_by_class": bmi_by_class,
        "indicators": indicators,
        "model_metrics": eval_metrics,
        "charts": [dist_chart, indicator_chart]
    }
    _INSIGHTS_CACHE[key] = payload
    return payload


def load_model(key):
    config = DATASETS[key]

    model_path = MODEL_DIR / config["model"]
    feature_path = MODEL_DIR / config["features"]

    if not model_path.exists() or not feature_path.exists():
        raise FileNotFoundError(
            "Model files are missing. Run python train_model.py first."
        )

    model = joblib.load(model_path)
    features = joblib.load(feature_path)

    return model, list(features)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/status")
def api_status():
    return jsonify({
        "success": True,
        "message": "Diabetes Risk Intelligence backend is running."
    })


@app.route("/api/dashboard")
def dashboard():
    try:
        total_records = sum(
            len(read_dataset(key)) for key in DATASETS
        )

        return jsonify({
            "success": True,
            "total_records": total_records,
            "datasets": len(DATASETS),
            "features": 21
        })

    except Exception as error:
        app.logger.exception("Dashboard error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/analyze")
def analyze():
    try:
        summaries = []
        charts = []

        for key in DATASETS:
            summary, chart = get_summary(key)
            summaries.append(summary)
            charts.append(chart)

        return jsonify({
            "success": True,
            "message": "Analysis completed.",
            "summaries": summaries,
            "charts": charts
        })

    except Exception as error:
        app.logger.exception("Analysis error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/compare")
def compare():
    try:
        comparison = []

        for key in DATASETS:
            summary, _ = get_summary(key)

            comparison.append({
                "dataset": summary["name"],
                "records": summary["records"],
                "features": summary["features"],
                "missing_values": summary["missing_values"],
                "duplicates": summary["duplicates"]
            })

        return jsonify({
            "success": True,
            "comparison": comparison
        })

    except Exception as error:
        app.logger.exception("Comparison error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/model-metrics")
def model_metrics():
    try:
        path = MODEL_DIR / "model_evaluation.csv"

        if not path.exists():
            raise FileNotFoundError(
                "Model evaluation file is missing. Run train_model.py."
            )

        df = pd.read_csv(path)

        return jsonify({
            "success": True,
            "metrics": df.to_dict(orient="records")
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/dataset/<key>")
def dataset_details(key):
    try:
        if key not in DATASETS:
            return jsonify({
                "success": False,
                "message": "Unknown dataset key."
            }), 404

        insights = get_dataset_insights(key)
        return jsonify({
            "success": True,
            **insights
        })

    except Exception as error:
        app.logger.exception("Dataset detail error")
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "success": False,
                "message": "No input data received."
            }), 400

        key = data.get("dataset")

        if key not in DATASETS:
            return jsonify({
                "success": False,
                "message": "Invalid prediction model selected."
            }), 400

        model, features = load_model(key)

        missing = [
            feature for feature in features
            if feature not in data
        ]

        if missing:
            return jsonify({
                "success": False,
                "message": "Missing fields: " + ", ".join(missing)
            }), 400

        values = {}

        for feature in features:
            try:
                value = float(data[feature])

                if not pd.notna(value):
                    raise ValueError()

                values[feature] = value

            except (ValueError, TypeError):
                return jsonify({
                    "success": False,
                    "message": f"Invalid value for {feature}."
                }), 400

        input_df = pd.DataFrame(
            [[values[feature] for feature in features]],
            columns=features
        )

        prediction = int(model.predict(input_df)[0])

        config = DATASETS[key]

        label = config["labels"].get(
            prediction, str(prediction)
        )

        probabilities = []
        confidence = None

        if hasattr(model, "predict_proba"):
            raw = model.predict_proba(input_df)[0]

            for class_id, probability in zip(model.classes_, raw):
                class_id = int(class_id)

                probabilities.append({
                    "class": class_id,
                    "label": config["labels"].get(
                        class_id, str(class_id)
                    ),
                    "probability": round(
                        float(probability) * 100, 2
                    )
                })

            confidence = next(
                item["probability"]
                for item in probabilities
                if item["class"] == prediction
            )

        return jsonify({
            "success": True,
            "dataset": config["name"],
            "prediction": label,
            "class_id": prediction,
            "confidence": confidence,
            "probabilities": probabilities
        })

    except Exception as error:
        app.logger.exception("Prediction error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


@app.route("/api/report/download")
def download_report():
    try:
        buffer = io.BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=35,
            leftMargin=35,
            topMargin=40,
            bottomMargin=40
        )

        styles = getSampleStyleSheet()
        story = []

        story.append(Paragraph(
            "Diabetes Risk Intelligence",
            styles["Title"]
        ))

        story.append(Spacer(1, 10))

        story.append(Paragraph(
            "Dataset Analysis and Model Evaluation Report",
            styles["Heading2"]
        ))

        story.append(Paragraph(
            "Generated: " + datetime.now().strftime(
                "%d %B %Y, %I:%M %p"
            ),
            styles["Normal"]
        ))

        story.append(Spacer(1, 20))

        story.append(Paragraph(
            "Dataset Analysis",
            styles["Heading2"]
        ))

        rows = [[
            "Dataset", "Records", "Features",
            "Missing", "Duplicates"
        ]]

        for key in DATASETS:
            summary, _ = get_summary(key)

            rows.append([
                summary["name"],
                str(summary["records"]),
                str(summary["features"]),
                str(summary["missing_values"]),
                str(summary["duplicates"])
            ])

        table = Table(
            rows,
            repeatRows=1,
            colWidths=[115, 75, 65, 65, 85]
        )

        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0),
             colors.HexColor("#176b55")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("PADDING", (0, 0), (-1, -1), 7),
            ("BACKGROUND", (0, 1), (-1, -1),
             colors.HexColor("#f1f7f3"))
        ]))

        story.append(table)
        story.append(Spacer(1, 20))

        metrics_path = MODEL_DIR / "model_evaluation.csv"

        if metrics_path.exists():
            metrics = pd.read_csv(metrics_path)

            story.append(Paragraph(
                "Model Evaluation",
                styles["Heading2"]
            ))

            metric_rows = [[
                "Dataset", "Accuracy", "Precision", "Recall", "F1"
            ]]

            for _, row in metrics.iterrows():
                metric_rows.append([
                    str(row["Dataset"]),
                    f"{row['Accuracy']}%",
                    f"{row['Precision']}%",
                    f"{row['Recall']}%",
                    f"{row['F1 Score']}%"
                ])

            metric_table = Table(
                metric_rows,
                repeatRows=1
            )

            metric_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0),
                 colors.HexColor("#176b55")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("PADDING", (0, 0), (-1, -1), 7)
            ]))

            story.append(metric_table)

        story.append(Spacer(1, 20))

        story.append(Paragraph(
            "Disclaimer: Model outputs are educational "
            "classification estimates and are not medical diagnoses.",
            styles["Italic"]
        ))

        document.build(story)
        buffer.seek(0)

        return send_file(
            buffer,
            as_attachment=True,
            download_name="Diabetes_Risk_Intelligence_Report.pdf",
            mimetype="application/pdf"
        )

    except Exception as error:
        app.logger.exception("Report generation error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
