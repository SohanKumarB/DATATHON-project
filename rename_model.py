
from pathlib import Path

# Model folder location
MODEL_DIR = Path(__file__).resolve().parent / "model"

# Old filename and correct filename
RENAMES = {
    "Diabetes 012 model.pkl": "Diabetes_012_model.pkl"
}

print("\nDIABETES RISK INTELLIGENCE")
print("MODEL FILE RENAMING")
print("-" * 40)

if not MODEL_DIR.exists():
    print("ERROR: Model folder not found!")
    raise SystemExit(1)

for old_name, new_name in RENAMES.items():

    old_path = MODEL_DIR / old_name
    new_path = MODEL_DIR / new_name

    if old_path.exists():

        if new_path.exists():
            print(f"Already exists: {new_name}")
        else:
            old_path.rename(new_path)
            print(f"Renamed successfully:")
            print(f"{old_name} -> {new_name}")

    elif new_path.exists():
        print(f"Already correctly named: {new_name}")

    else:
        print(f"File not found: {old_name}")

print("-" * 40)
print("Renaming process completed!")
