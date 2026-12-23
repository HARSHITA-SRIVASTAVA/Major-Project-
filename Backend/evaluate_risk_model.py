# Evaluation script for the Random Forest stress classifier.
# Generates the confusion matrix (and metrics) on the 220 test samples.
import os

import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
)

BASE = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(BASE, "data", "risk", "StressLevelDataset.csv")

df = pd.read_csv(CSV)
X = df.drop("stress_level", axis=1)
y = df["stress_level"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
model = RandomForestClassifier(random_state=42)
model.fit(X_train, y_train)
y_pred = model.predict(X_test)

print("Test samples:", len(y_test))
print("Accuracy:", accuracy_score(y_test, y_pred))
print(classification_report(y_test, y_pred))
print("Confusion matrix:\n", confusion_matrix(y_test, y_pred))

fig, ax = plt.subplots(figsize=(6, 5))
ConfusionMatrixDisplay.from_predictions(
    y_test,
    y_pred,
    display_labels=["Low (0)", "Medium (1)", "High (2)"],
    cmap="Blues",
    ax=ax,
)
ax.set_title("Random Forest Confusion Matrix (220 test samples)")
fig.tight_layout()
out = os.path.join(BASE, "confusion_matrix_rf.png")
fig.savefig(out, dpi=150)
print("Saved:", out)
plt.close(fig)
