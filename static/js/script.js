
document.addEventListener("DOMContentLoaded", () => {

    console.log("Website initialized.");

    // =====================================
    // API HELPER
    // =====================================

    async function api(url, options = {}) {
        const response = await fetch(url, options);
        const contentType = response.headers.get("content-type") || "";
        let data = null;

        if (contentType.includes("application/json")) {
            data = await response.json();
        } else {
            const text = await response.text();
            throw new Error(`Server returned HTTP ${response.status}: ${text.slice(0, 120)}`);
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.message || `Request failed with status ${response.status}.`);
        }

        return data;
    }

    // =====================================
    // MOBILE MENU
    // =====================================

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.querySelector(".nav-links");

    menuToggle?.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

    navLinks?.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
        });
    });

    // =====================================
    // DASHBOARD
    // =====================================

    async function loadDashboard() {
        try {
            const data = await api("/api/dashboard");

            document.getElementById("totalRecords").textContent =
                Number(data.total_records).toLocaleString("en-IN");

        } catch (error) {
            console.error("Dashboard:", error.message);
        }
    }

    loadDashboard();

    // =====================================
    // DATASET ANALYSIS
    // =====================================

    const exploreButton = document.getElementById("exploreDatasets");
    const analysisPanel = document.getElementById("analysisPanel");
    const analysisMessage = document.getElementById("analysisMessage");
    const analysisStats = document.getElementById("analysisStats");
    const datasetCharts = document.getElementById("datasetCharts");

    exploreButton?.addEventListener("click", async () => {

        analysisPanel.hidden = false;
        analysisMessage.textContent = "Calculating dataset statistics...";
        analysisStats.innerHTML = "";
        datasetCharts.innerHTML = "";

        exploreButton.disabled = true;
        exploreButton.textContent = "Analyzing...";

        try {

            const data = await api("/api/analyze");

            data.summaries.forEach(item => {

                const card = document.createElement("article");
                card.className = "analysis-stat-card";

                const heading = document.createElement("h4");
                heading.textContent = item.name;
                card.appendChild(heading);

                const details = [
                    ["Total Records", item.records.toLocaleString("en-IN")],
                    ["Features", item.features],
                    ["Columns", item.columns],
                    ["Missing Values", item.missing_values],
                    ["Duplicate Records", item.duplicates]
                ];

                details.forEach(([label, value]) => {
                    const p = document.createElement("p");
                    p.textContent = `${label}: ${value}`;
                    card.appendChild(p);
                });

                const subheading = document.createElement("h5");
                subheading.textContent = "Class Distribution";
                card.appendChild(subheading);

                item.distribution.forEach(category => {

                    const p = document.createElement("p");

                    p.textContent =
                        `${category.label}: ${category.count.toLocaleString("en-IN")} (${category.percentage}%)`;

                    card.appendChild(p);
                });

                analysisStats.appendChild(card);
            });

            if (typeof Plotly === "undefined") {
                throw new Error("Plotly is unavailable. Check your internet connection.");
            }

            for (let i = 0; i < data.charts.length; i++) {

                const chart = data.charts[i];

                const container = document.createElement("div");
                container.className = "chart-container";

                datasetCharts.appendChild(container);

                await Plotly.newPlot(
                    container,
                    chart.data,
                    chart.layout,
                    {
                        responsive: true,
                        displaylogo: false
                    }
                );
            }

            analysisMessage.textContent =
                "All dataset calculations completed successfully.";

            analysisPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            console.error(error);
            analysisMessage.textContent = error.message;

        } finally {

            exploreButton.disabled = false;
            exploreButton.textContent = "Explore Data Analysis →";
        }
    });

    // =====================================
    // DATASET COMPARISON
    // =====================================

    const compareButton = document.getElementById("compareDatasets");

    compareButton?.addEventListener("click", async () => {

        const panel = document.getElementById("comparisonPanel");
        const message = document.getElementById("comparisonMessage");
        const output = document.getElementById("comparisonResult");

        panel.hidden = false;
        message.textContent = "Comparing datasets...";
        output.innerHTML = "";

        compareButton.disabled = true;

        try {

            const data = await api("/api/compare");

            const table = document.createElement("table");
            table.className = "data-table";

            const headings = [
                "Dataset",
                "Records",
                "Features",
                "Missing Values",
                "Duplicates"
            ];

            const thead = document.createElement("thead");
            const headerRow = document.createElement("tr");

            headings.forEach(text => {
                const th = document.createElement("th");
                th.textContent = text;
                headerRow.appendChild(th);
            });

            thead.appendChild(headerRow);
            table.appendChild(thead);

            const tbody = document.createElement("tbody");

            data.comparison.forEach(item => {

                const row = document.createElement("tr");

                [
                    item.dataset,
                    item.records.toLocaleString("en-IN"),
                    item.features,
                    item.missing_values,
                    item.duplicates
                ].forEach(value => {

                    const td = document.createElement("td");
                    td.textContent = value;
                    row.appendChild(td);
                });

                tbody.appendChild(row);
            });

            table.appendChild(tbody);

            const wrapper = document.createElement("div");
            wrapper.className = "table-scroll";
            wrapper.appendChild(table);

            output.appendChild(wrapper);

            message.textContent =
                "Dataset comparison calculated successfully.";

            panel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            message.textContent = error.message;
            console.error(error);

        } finally {

            compareButton.disabled = false;
        }
    });

    // =====================================
    // MODEL EVALUATION
    // =====================================

    const metricsButton = document.getElementById("loadMetrics");

    metricsButton?.addEventListener("click", async () => {

        const message = document.getElementById("metricsMessage");
        const output = document.getElementById("metricsResult");

        message.textContent = "Loading model evaluation...";
        output.innerHTML = "";

        metricsButton.disabled = true;

        try {

            const data = await api("/api/model-metrics");

            const table = document.createElement("table");
            table.className = "data-table";

            const headings = [
                "Dataset",
                "Accuracy",
                "Precision",
                "Recall",
                "F1 Score"
            ];

            const thead = document.createElement("thead");
            const headerRow = document.createElement("tr");

            headings.forEach(item => {
                const th = document.createElement("th");
                th.textContent = item;
                headerRow.appendChild(th);
            });

            thead.appendChild(headerRow);
            table.appendChild(thead);

            const tbody = document.createElement("tbody");

            data.metrics.forEach(item => {

                const row = document.createElement("tr");

                [
                    item.Dataset,
                    item.Accuracy + "%",
                    item.Precision + "%",
                    item.Recall + "%",
                    item["F1 Score"] + "%"
                ].forEach(value => {

                    const td = document.createElement("td");
                    td.textContent = value;
                    row.appendChild(td);
                });

                tbody.appendChild(row);
            });

            table.appendChild(tbody);
            output.appendChild(table);

            message.textContent =
                "Model evaluation results loaded.";

        } catch (error) {

            message.textContent = error.message;
            console.error(error);

        } finally {

            metricsButton.disabled = false;
        }
    });

    // =====================================
    // PREDICTION
    // =====================================

    const riskForm = document.getElementById("riskForm");
    const predictButton = document.getElementById("predictButton");
    const predictionResult = document.getElementById("predictionResult");

    riskForm?.addEventListener("submit", async event => {

        event.preventDefault();

        if (!riskForm.reportValidity()) return;

        predictButton.disabled = true;
        predictButton.textContent = "Calculating...";

        predictionResult.hidden = false;
        predictionResult.innerHTML = "Processing input values...";

        try {

            const formData = new FormData(riskForm);
            const input = {};

            formData.forEach((value, key) => {

                input[key] = key === "dataset"
                    ? value
                    : Number(value);
            });

            console.log("Input submitted:", input);

            const result = await api("/api/predict", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(input)
            });

            predictionResult.innerHTML = "";

            function addText(text, heading = false) {

                const element = document.createElement(
                    heading ? "h3" : "p"
                );

                element.textContent = text;
                predictionResult.appendChild(element);
            }

            addText("Prediction Result", true);
            addText("Selected Model: " + result.dataset);
            addText("Predicted Category: " + result.prediction);

            if (result.confidence !== null) {

                addText(
                    "Model probability for predicted category: " +
                    result.confidence + "%"
                );
            }

            if (result.probabilities.length > 0) {

                addText("Class Probability Details", true);

                const barList = document.createElement("div");
                barList.className = "prob-bar-list";

                result.probabilities.forEach(item => {
                    const row = document.createElement("div");
                    row.className = "prob-bar-item";

                    const labelRow = document.createElement("div");
                    labelRow.className = "prob-bar-label";

                    const nameSpan = document.createElement("span");
                    nameSpan.textContent = item.label;

                    const pctSpan = document.createElement("span");
                    pctSpan.textContent = `${item.probability}%`;

                    labelRow.appendChild(nameSpan);
                    labelRow.appendChild(pctSpan);

                    const track = document.createElement("div");
                    track.className = "prob-bar-track";

                    const fill = document.createElement("div");
                    fill.className = "prob-bar-fill";
                    fill.style.width = `${Math.min(100, Math.max(0, Number(item.probability)))}%`;

                    track.appendChild(fill);
                    row.appendChild(labelRow);
                    row.appendChild(track);
                    barList.appendChild(row);
                });

                predictionResult.appendChild(barList);
            }

            const disclaimer = document.createElement("p");

            disclaimer.className = "result-disclaimer";

            disclaimer.textContent =
                "This is an educational machine-learning classification, not a medical diagnosis.";

            predictionResult.appendChild(disclaimer);

            predictionResult.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });

        } catch (error) {

            console.error("Prediction error:", error);
            predictionResult.textContent =
                "Prediction error: " + error.message;

        } finally {

            predictButton.disabled = false;
            predictButton.textContent =
                "Analyze Health Indicators →";
        }
    });

    // =====================================
    // PDF DOWNLOAD
    // =====================================

    function downloadPDF() {
        window.location.href = "/api/report/download";
    }

    document.getElementById("downloadReport")
        ?.addEventListener("click", downloadPDF);

    // =====================================
    // REPORT POPUP
    // =====================================

    const reportModal = document.getElementById("reportModal");

    if (reportModal) {

        try {

            if (!sessionStorage.getItem("reportPromptShown")) {

                reportModal.hidden = false;

                sessionStorage.setItem(
                    "reportPromptShown",
                    "true"
                );
            }

        } catch (error) {
            console.warn(error);
        }
    }

    document.getElementById("confirmReport")
        ?.addEventListener("click", () => {

            reportModal.hidden = true;
            downloadPDF();
        });

    document.getElementById("skipReport")
        ?.addEventListener("click", () => {

            reportModal.hidden = true;
        });

    // =====================================
    // SMOOTH SCROLLING
    // =====================================

    document.querySelectorAll('a[href^="#"]').forEach(link => {

        link.addEventListener("click", event => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (target) {
                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth"
                });
            }
        });
    });

    // =====================================
    // INTERACTIVE CARDS & TRAYS
    // =====================================

    function createEl(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    function addKeyboardActivation(el, handler) {
        el.addEventListener("click", handler);
        el.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handler(event);
            }
        });
    }

    function clearActiveGroup(selector) {
        document.querySelectorAll(selector).forEach(el => {
            el.classList.remove("is-active");
            if (el.hasAttribute("aria-expanded")) {
                el.setAttribute("aria-expanded", "false");
            }
        });
    }

    function buildDrawerHeader(title, subtitle, onClose) {
        const header = createEl("div", "drawer-header");
        const titleWrap = createEl("div");
        titleWrap.appendChild(createEl("h3", "", title));
        if (subtitle) {
            titleWrap.appendChild(createEl("p", "drawer-subtitle", subtitle));
        }

        const closeBtn = createEl("button", "drawer-close", "×");
        closeBtn.type = "button";
        closeBtn.setAttribute("aria-label", "Close details");
        closeBtn.addEventListener("click", onClose);

        header.appendChild(titleWrap);
        header.appendChild(closeBtn);
        return header;
    }

    function buildMetricBoxes(items) {
        const wrap = createEl("div", "drawer-metrics");
        items.forEach(([label, value]) => {
            const box = createEl("div", "drawer-metric-box");
            box.appendChild(createEl("small", "", label));
            box.appendChild(createEl("strong", "", String(value)));
            wrap.appendChild(box);
        });
        return wrap;
    }

    // 1. STATISTICS TRAY
    const trayPanel = document.getElementById("trayDetailPanel");
    let activeTrayKey = null;

    function closeTrayPanel() {
        activeTrayKey = null;
        clearActiveGroup("[data-tray]");
        if (trayPanel) {
            trayPanel.hidden = true;
            trayPanel.innerHTML = "";
        }
    }

    async function openTray(key) {
        if (!trayPanel) return;

        if (activeTrayKey === key && !trayPanel.hidden) {
            closeTrayPanel();
            return;
        }

        activeTrayKey = key;
        clearActiveGroup("[data-tray]");
        const trigger = document.querySelector(`[data-tray="${key}"]`);
        trigger?.classList.add("is-active");
        trigger?.setAttribute("aria-expanded", "true");

        trayPanel.hidden = false;
        trayPanel.innerHTML = "";

        if (key === "records" || key === "datasets") {
            trayPanel.appendChild(buildDrawerHeader(
                key === "records" ? "Dataset Records Breakdown" : "BRFSS 2015 Datasets Overview",
                "Live counts loaded directly from the project CSV files.",
                closeTrayPanel
            ));
            const statusP = createEl("p", "drawer-subtitle", "Loading dataset breakdown...");
            trayPanel.appendChild(statusP);

            try {
                const data = await api("/api/compare");
                statusP.remove();

                const total = data.comparison.reduce((acc, row) => acc + row.records, 0);
                const totalDupes = data.comparison.reduce((acc, row) => acc + row.duplicates, 0);

                trayPanel.appendChild(buildMetricBoxes([
                    ["Combined Records", total.toLocaleString("en-IN")],
                    ["Total Datasets", data.comparison.length],
                    ["Missing Values", "0"],
                    ["Total Duplicates", totalDupes.toLocaleString("en-IN")]
                ]));

                const grid = createEl("div", "drawer-grid");
                const datasetKeyMap = {
                    "Diabetes 012": "diabetes_012",
                    "Binary 50/50": "binary_5050",
                    "Binary Full": "binary_full"
                };

                data.comparison.forEach(item => {
                    const card = createEl("div", "drawer-subcard");
                    card.appendChild(createEl("h4", "", item.dataset));
                    card.appendChild(createEl("p", "", `Records: ${item.records.toLocaleString("en-IN")}`));
                    card.appendChild(createEl("p", "", `Features: ${item.features} | Missing: ${item.missing_values}`));
                    card.appendChild(createEl("p", "", `Duplicates: ${item.duplicates.toLocaleString("en-IN")}`));

                    const inspectBtn = createEl("button", "secondary-button", "Inspect Dataset →");
                    inspectBtn.type = "button";
                    inspectBtn.style.marginTop = "10px";
                    inspectBtn.addEventListener("click", () => {
                        const dsKey = datasetKeyMap[item.dataset];
                        document.getElementById("datasets")?.scrollIntoView({ behavior: "smooth" });
                        if (dsKey) openDatasetCard(dsKey);
                    });
                    card.appendChild(inspectBtn);
                    grid.appendChild(card);
                });

                trayPanel.appendChild(grid);
            } catch (error) {
                statusP.textContent = `Failed to load breakdown: ${error.message}`;
            }
        } else if (key === "features") {
            trayPanel.appendChild(buildDrawerHeader(
                "21 BRFSS 2015 Health Indicator Features",
                "Every prediction model uses these exact 21 survey indicators.",
                closeTrayPanel
            ));

            const groups = [
                {
                    title: "Cardiovascular & Metabolic (4)",
                    items: ["HighBP (High Blood Pressure)", "HighChol (High Cholesterol)", "CholCheck (Cholesterol Check)", "BMI (Body Mass Index)"]
                },
                {
                    title: "Medical History & Health Status (6)",
                    items: ["Stroke", "HeartDiseaseorAttack", "GenHlth (1-5 Scale)", "MentHlth (0-30 Days)", "PhysHlth (0-30 Days)", "DiffWalk (Difficulty Walking)"]
                },
                {
                    title: "Lifestyle & Healthcare Access (7)",
                    items: ["Smoker", "PhysActivity", "Fruits", "Veggies", "HvyAlcoholConsump", "AnyHealthcare", "NoDocbcCost"]
                },
                {
                    title: "Demographics (4)",
                    items: ["Sex (0/1)", "Age (1-13 Category)", "Education (1-6 Scale)", "Income (1-8 Scale)"]
                }
            ];

            const grid = createEl("div", "drawer-grid");
            groups.forEach(group => {
                const card = createEl("div", "drawer-subcard");
                card.appendChild(createEl("h4", "", group.title));
                const chips = createEl("div", "chip-list");
                group.items.forEach(text => chips.appendChild(createEl("span", "chip", text)));
                card.appendChild(chips);
                grid.appendChild(card);
            });
            trayPanel.appendChild(grid);
        } else if (key === "models") {
            trayPanel.appendChild(buildDrawerHeader(
                "Machine Learning Prediction Models",
                "StandardScaler + balanced Logistic Regression trained with an 80/20 stratified split.",
                closeTrayPanel
            ));
            const statusP = createEl("p", "drawer-subtitle", "Loading model evaluation metrics...");
            trayPanel.appendChild(statusP);

            try {
                const data = await api("/api/model-metrics");
                statusP.remove();

                const grid = createEl("div", "drawer-grid");
                data.metrics.forEach(m => {
                    const card = createEl("div", "drawer-subcard");
                    card.appendChild(createEl("h4", "", m.Dataset.replaceAll("_", " ")));
                    card.appendChild(createEl("p", "", `Accuracy: ${m.Accuracy}% | F1 Score: ${m["F1 Score"]}%`));
                    card.appendChild(createEl("p", "", `Macro Precision: ${m.Precision}% | Macro Recall: ${m.Recall}%`));
                    card.appendChild(createEl("p", "", `Training Dataset Rows: ${Number(m.Records).toLocaleString("en-IN")}`));
                    grid.appendChild(card);
                });
                trayPanel.appendChild(grid);

                const actions = createEl("div", "drawer-actions");
                const tryBtn = createEl("button", "primary-button", "Go to Risk Assessment →");
                tryBtn.type = "button";
                tryBtn.addEventListener("click", () => {
                    document.getElementById("assessment")?.scrollIntoView({ behavior: "smooth" });
                });
                actions.appendChild(tryBtn);
                trayPanel.appendChild(actions);
            } catch (error) {
                statusP.textContent = `Could not load model metrics: ${error.message}`;
            }
        }
    }

    document.querySelectorAll("[data-tray]").forEach(item => {
        addKeyboardActivation(item, () => openTray(item.dataset.tray));
    });

    // Hero card & hero mini-stats jump to the tray and open it
    document.querySelectorAll("[data-tray-jump]").forEach(el => {
        addKeyboardActivation(el, event => {
            event.stopPropagation();
            const targetKey = el.dataset.trayJump;
            document.getElementById("statsTray")?.scrollIntoView({ behavior: "smooth", block: "start" });
            openTray(targetKey);
        });
    });

    // 2. ABOUT CARDS
    const aboutPanel = document.getElementById("aboutDetailPanel");
    let activeAboutKey = null;

    const ABOUT_CONTENT = {
        analysis: {
            title: "Data Analysis & Quality Pipeline",
            subtitle: "Automated exploratory inspection across all three BRFSS 2015 CSV datasets.",
            metrics: [
                ["Total CSV Files", "3"],
                ["Missing Values", "0"],
                ["Survey Indicators", "21"],
                ["Target Formats", "Binary & 3-Class"]
            ],
            bullets: [
                "Inspects shape, column types, missing values, and exact duplicate record counts.",
                "Computes class distribution percentages to surface class imbalance in Binary Full and Diabetes 012.",
                "Analyzes key risk drivers including BMI, HighBP, HighChol, and Physical Activity."
            ],
            actionLabel: "Run Live Dataset Analysis →",
            action: () => {
                document.getElementById("datasets")?.scrollIntoView({ behavior: "smooth" });
                document.getElementById("exploreDatasets")?.click();
            }
        },
        ml: {
            title: "Machine Learning Architecture",
            subtitle: "Consistent preprocessing pipeline for both model training and live risk predictions.",
            metrics: [
                ["Train / Test Split", "80% / 20%"],
                ["Splitting Strategy", "Stratified"],
                ["Preprocessing", "StandardScaler"],
                ["Imbalance Handling", "Balanced Weights"]
            ],
            bullets: [
                "Applies StandardScaler inside a scikit-learn Pipeline so scaling is fit strictly on training folds (preventing data leakage).",
                "Uses class_weight='balanced' to penalize minority-class errors on imbalanced survey datasets.",
                "Evaluates models on held-out test sets using Accuracy, Macro Precision, Macro Recall, and Macro F1."
            ],
            actionLabel: "View Model Performance →",
            action: () => {
                document.getElementById("metricsPanel")?.scrollIntoView({ behavior: "smooth" });
                document.getElementById("loadMetrics")?.click();
            }
        },
        awareness: {
            title: "Preventive Health Awareness",
            subtitle: "Connecting statistical patterns from survey indicators to everyday preventive habits.",
            metrics: [
                ["Nutrition Flags", "Fruits & Veggies"],
                ["Activity Flag", "PhysActivity"],
                ["Clinical Checks", "BP & Cholesterol"],
                ["Output Type", "Educational Only"]
            ],
            bullets: [
                "Highlights modifiable lifestyle indicators tracked in BRFSS 2015 such as BMI, physical activity, and smoking.",
                "Encourages routine blood pressure and cholesterol screening alongside balanced nutrition.",
                "Provides clear non-diagnostic disclaimers so outputs support informed conversations with clinicians."
            ],
            actionLabel: "Explore Healthy Habits →",
            action: () => {
                document.getElementById("prevention")?.scrollIntoView({ behavior: "smooth" });
            }
        }
    };

    function closeAboutPanel() {
        activeAboutKey = null;
        clearActiveGroup("[data-about]");
        if (aboutPanel) {
            aboutPanel.hidden = true;
            aboutPanel.innerHTML = "";
        }
    }

    function openAboutCard(key) {
        if (!aboutPanel || !ABOUT_CONTENT[key]) return;
        if (activeAboutKey === key && !aboutPanel.hidden) {
            closeAboutPanel();
            return;
        }

        activeAboutKey = key;
        clearActiveGroup("[data-about]");
        const card = document.querySelector(`[data-about="${key}"]`);
        card?.classList.add("is-active");
        card?.setAttribute("aria-expanded", "true");

        const info = ABOUT_CONTENT[key];
        aboutPanel.hidden = false;
        aboutPanel.innerHTML = "";
        aboutPanel.appendChild(buildDrawerHeader(info.title, info.subtitle, closeAboutPanel));
        aboutPanel.appendChild(buildMetricBoxes(info.metrics));

        const sub = createEl("div", "drawer-subcard");
        sub.appendChild(createEl("h4", "", "Key Highlights"));
        const ul = createEl("ul");
        info.bullets.forEach(line => ul.appendChild(createEl("li", "", line)));
        sub.appendChild(ul);
        aboutPanel.appendChild(sub);

        const actions = createEl("div", "drawer-actions");
        const btn = createEl("button", "primary-button", info.actionLabel);
        btn.type = "button";
        btn.addEventListener("click", info.action);
        actions.appendChild(btn);
        aboutPanel.appendChild(actions);
    }

    document.querySelectorAll("[data-about]").forEach(card => {
        addKeyboardActivation(card, () => openAboutCard(card.dataset.about));
    });

    // 3. DATASET CARDS
    const datasetPanel = document.getElementById("datasetDetailPanel");
    let activeDatasetKey = null;

    function closeDatasetPanel() {
        activeDatasetKey = null;
        clearActiveGroup("[data-dataset]");
        if (datasetPanel) {
            datasetPanel.hidden = true;
            datasetPanel.innerHTML = "";
        }
    }

    async function openDatasetCard(key) {
        if (!datasetPanel) return;
        if (activeDatasetKey === key && !datasetPanel.hidden) {
            closeDatasetPanel();
            return;
        }

        activeDatasetKey = key;
        clearActiveGroup("[data-dataset]");
        const card = document.querySelector(`[data-dataset="${key}"]`);
        card?.classList.add("is-active");
        card?.setAttribute("aria-expanded", "true");

        datasetPanel.hidden = false;
        datasetPanel.innerHTML = "";
        datasetPanel.appendChild(buildDrawerHeader(
            "Loading Dataset Insights...",
            "Fetching class distribution, BMI averages, and indicator rates from the CSV.",
            closeDatasetPanel
        ));

        try {
            const data = await api(`/api/dataset/${key}`);
            const s = data.summary;

            datasetPanel.innerHTML = "";
            datasetPanel.appendChild(buildDrawerHeader(
                `${s.name} — Detailed Insights`,
                s.description,
                closeDatasetPanel
            ));

            datasetPanel.appendChild(buildMetricBoxes([
                ["Total Records", s.records.toLocaleString("en-IN")],
                ["Unique Records", s.unique_records.toLocaleString("en-IN")],
                ["Duplicate Rows", s.duplicates.toLocaleString("en-IN")],
                ["Missing Values", s.missing_values],
                ["Features", s.features]
            ]));

            const grid = createEl("div", "drawer-grid");

            const distBox = createEl("div", "drawer-subcard");
            distBox.appendChild(createEl("h4", "", "Class Distribution"));
            s.distribution.forEach(item => {
                distBox.appendChild(createEl(
                    "p",
                    "",
                    `${item.label}: ${item.count.toLocaleString("en-IN")} (${item.percentage}%)`
                ));
            });
            grid.appendChild(distBox);

            const bmiBox = createEl("div", "drawer-subcard");
            bmiBox.appendChild(createEl("h4", "", "Mean BMI by Category"));
            data.bmi_by_class.forEach(item => {
                bmiBox.appendChild(createEl("p", "", `${item.label}: ${item.mean_bmi}`));
            });
            grid.appendChild(bmiBox);

            if (data.model_metrics) {
                const m = data.model_metrics;
                const evalBox = createEl("div", "drawer-subcard");
                evalBox.appendChild(createEl("h4", "", "Trained Model Metrics"));
                evalBox.appendChild(createEl("p", "", `Accuracy: ${m.Accuracy}%`));
                evalBox.appendChild(createEl("p", "", `Macro Precision: ${m.Precision}%`));
                evalBox.appendChild(createEl("p", "", `Macro Recall: ${m.Recall}%`));
                evalBox.appendChild(createEl("p", "", `Macro F1 Score: ${m["F1 Score"]}%`));
                grid.appendChild(evalBox);
            }

            datasetPanel.appendChild(grid);

            if (typeof Plotly !== "undefined" && Array.isArray(data.charts)) {
                const chartsWrap = createEl("div", "drawer-charts");
                for (const chart of data.charts) {
                    const chartBox = createEl("div", "drawer-chart-box");
                    chartsWrap.appendChild(chartBox);
                    await Plotly.newPlot(chartBox, chart.data, chart.layout, {
                        responsive: true,
                        displaylogo: false
                    });
                }
                datasetPanel.appendChild(chartsWrap);
            }

            const actions = createEl("div", "drawer-actions");
            const useModelBtn = createEl("button", "primary-button", `Use ${s.name} in Risk Assessment →`);
            useModelBtn.type = "button";
            useModelBtn.addEventListener("click", () => {
                const select = document.getElementById("datasetSelect");
                if (select) {
                    select.value = key;
                }
                document.getElementById("assessment")?.scrollIntoView({ behavior: "smooth" });
            });
            actions.appendChild(useModelBtn);
            datasetPanel.appendChild(actions);

            datasetPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
        } catch (error) {
            datasetPanel.innerHTML = "";
            datasetPanel.appendChild(buildDrawerHeader(
                "Dataset Insights Error",
                error.message,
                closeDatasetPanel
            ));
        }
    }

    document.querySelectorAll("[data-dataset]").forEach(card => {
        addKeyboardActivation(card, () => openDatasetCard(card.dataset.dataset));
    });

    // 4. PREVENTION CARDS
    const preventionPanel = document.getElementById("preventionDetailPanel");
    let activePreventionKey = null;

    const PREVENTION_CONTENT = {
        nutrition: {
            title: "Balanced Nutrition & Weight Management",
            subtitle: "How dietary patterns relate to BMI and metabolic health indicators in BRFSS 2015.",
            metrics: [
                ["Dataset Indicators", "Fruits, Veggies, BMI"],
                ["Alcohol Indicator", "HvyAlcoholConsump"],
                ["Focus Area", "Glycemic Balance"]
            ],
            tips: [
                "Prioritize daily whole vegetables, fiber-rich foods, and whole fruits instead of refined sugars.",
                "Maintain a healthy Body Mass Index (BMI) through sustainable portion control and balanced meals.",
                "Limit sugar-sweetened beverages and heavy alcohol intake."
            ]
        },
        activity: {
            title: "Regular Physical Activity",
            subtitle: "Active movement supports insulin sensitivity, cardiovascular fitness, and mobility.",
            metrics: [
                ["Dataset Indicator", "PhysActivity"],
                ["Mobility Indicator", "DiffWalk"],
                ["Physical Health", "PhysHlth (0–30 Days)"]
            ],
            tips: [
                "Aim for regular moderate aerobic activity such as brisk walking, cycling, or swimming across the week.",
                "Break up long periods of sitting with short movement intervals throughout the day.",
                "Consult a healthcare provider before starting an intense exercise routine if you experience difficulty walking or chest discomfort."
            ]
        },
        checkups: {
            title: "Preventive Health Checkups",
            subtitle: "Routine screening tracks blood pressure, cholesterol, and blood glucose before complications develop.",
            metrics: [
                ["Screening Flags", "CholCheck, HighBP, HighChol"],
                ["Access Flags", "AnyHealthcare, NoDocbcCost"],
                ["Self-Rated Health", "GenHlth (1–5)"]
            ],
            tips: [
                "Schedule periodic blood glucose (A1C / fasting plasma glucose), blood pressure, and lipid panel checks.",
                "Share family history, BMI changes, and general health concerns with a qualified clinician.",
                "Never rely on an educational ML prediction tool as a substitute for clinical testing or medical advice."
            ]
        }
    };

    function closePreventionPanel() {
        activePreventionKey = null;
        clearActiveGroup("[data-prevention]");
        if (preventionPanel) {
            preventionPanel.hidden = true;
            preventionPanel.innerHTML = "";
        }
    }

    function openPreventionCard(key) {
        if (!preventionPanel || !PREVENTION_CONTENT[key]) return;
        if (activePreventionKey === key && !preventionPanel.hidden) {
            closePreventionPanel();
            return;
        }

        activePreventionKey = key;
        clearActiveGroup("[data-prevention]");
        const card = document.querySelector(`[data-prevention="${key}"]`);
        card?.classList.add("is-active");
        card?.setAttribute("aria-expanded", "true");

        const info = PREVENTION_CONTENT[key];
        preventionPanel.hidden = false;
        preventionPanel.innerHTML = "";
        preventionPanel.appendChild(buildDrawerHeader(info.title, info.subtitle, closePreventionPanel));
        preventionPanel.appendChild(buildMetricBoxes(info.metrics));

        const sub = createEl("div", "drawer-subcard");
        sub.appendChild(createEl("h4", "", "Evidence-Aligned Preventive Steps"));
        const ul = createEl("ul");
        info.tips.forEach(tip => ul.appendChild(createEl("li", "", tip)));
        sub.appendChild(ul);
        preventionPanel.appendChild(sub);
    }

    document.querySelectorAll("[data-prevention]").forEach(card => {
        addKeyboardActivation(card, () => openPreventionCard(card.dataset.prevention));
    });

    console.log("All features connected successfully.");

});
