import subprocess
import os

def run():
    cwd = r"d:\eduplayAI"
    url = "https://github.com/Pavithra-csbs/eduplayAI.git"
    
    # 1. Kill old git state
    import shutil
    git_dir = os.path.join(cwd, ".git")
    if os.path.exists(git_dir):
        shutil.rmtree(git_dir, ignore_errors=True)
    
    # 2. Init fresh
    subprocess.run(["git", "init"], cwd=cwd)
    subprocess.run(["git", "config", "user.email", "Pavithra-csbs@users.noreply.github.com"], cwd=cwd)
    subprocess.run(["git", "config", "user.name", "Pavithra-csbs"], cwd=cwd)
    subprocess.run(["git", "remote", "add", "origin", url], cwd=cwd)
    
    # 3. Stage and commit
    subprocess.run(["git", "add", "."], cwd=cwd)
    subprocess.run(["git", "commit", "-m", "Initial commit - EduPlay AI"], cwd=cwd)
    subprocess.run(["git", "branch", "-M", "main"], cwd=cwd)
    
    # 4. Push
    print(f"Starting fresh push to {url}...")
    result = subprocess.run(["git", "push", "-u", "origin", "main", "--force"], 
                          cwd=cwd, capture_output=True, text=True)
    
    print("STDOUT:", result.stdout)
    print("STDERR:", result.stderr)
    print("Return Code:", result.returncode)

if __name__ == "__main__":
    run()
