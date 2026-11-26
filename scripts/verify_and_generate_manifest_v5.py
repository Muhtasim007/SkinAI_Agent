import os
import hashlib
import csv

V5_DIR = os.path.abspath('journal_results_final_v5')
MANIFEST_CSV = os.path.join(V5_DIR, 'FINAL_EVIDENCE_SHA256_V5.csv')
VERIFICATION_TXT = os.path.join(V5_DIR, 'FINAL_HASH_VERIFICATION_V5.txt')

def compute_sha256(filepath):
    h = hashlib.sha256()
    with open(filepath, 'rb') as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()

# 1. Collect all files in V5_DIR
all_files = []
for root, dirs, files in os.walk(V5_DIR):
    for f in sorted(files):
        if f in ['FINAL_EVIDENCE_SHA256_V5.csv', 'FINAL_HASH_VERIFICATION_V5.txt', '.DS_Store']:
            continue
        full_path = os.path.join(root, f)
        rel_path = os.path.relpath(full_path, V5_DIR)
        all_files.append((rel_path, full_path))

all_files.sort(key=lambda x: x[0])

# 2. Write FINAL_EVIDENCE_SHA256_V5.csv
manifest_rows = []
for rel_path, full_path in all_files:
    sha = compute_sha256(full_path)
    size = os.path.getsize(full_path)
    manifest_rows.append({'relative_path': rel_path, 'sha256': sha, 'bytes': size})

with open(MANIFEST_CSV, 'w', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=['relative_path', 'sha256', 'bytes'])
    writer.writeheader()
    for row in manifest_rows:
        writer.writerow(row)

print(f"Generated {MANIFEST_CSV} with {len(manifest_rows)} files.")

# 3. Independent Re-verification
mismatches = 0
checked_count = 0

with open(MANIFEST_CSV, 'r') as f:
    reader = csv.DictReader(f)
    for row in reader:
        checked_count += 1
        target_file = os.path.join(V5_DIR, row['relative_path'])
        if not os.path.exists(target_file):
            print(f"ERROR: Missing file {row['relative_path']}")
            mismatches += 1
            continue
        actual_sha = compute_sha256(target_file)
        if actual_sha != row['sha256']:
            print(f"ERROR: Hash mismatch for {row['relative_path']}: expected {row['sha256']}, got {actual_sha}")
            mismatches += 1

status_str = "PASS" if mismatches == 0 else "FAIL"

verification_content = f"""Files checked: {checked_count}
Hash mismatches: {mismatches}
Status: {status_str}
"""

with open(VERIFICATION_TXT, 'w') as f:
    f.write(verification_content)

print(f"Generated {VERIFICATION_TXT}:")
print(verification_content)

if mismatches != 0:
    raise SystemExit(1)
