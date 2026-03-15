import os
import glob
import time

uploads_dir = "uploads"
files = glob.glob(os.path.join(uploads_dir, "*.*"))
sorted_files = sorted(files, key=os.path.getmtime, reverse=True)

with open("file_list.txt", "w") as f:
    for path in sorted_files[:10]:
        t = time.ctime(os.path.getmtime(path))
        size = os.path.getsize(path)
        f.write(f"{path} | {t} | {size} bytes\n")

print(f"List of {len(sorted_files[:10])} recent files written to file_list.txt")
