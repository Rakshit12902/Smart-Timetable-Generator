import os
import re

ENDPOINTS_DIR = r"c:\newidea tryout\college-timetable\backend\app\api\endpoints"
FILES_TO_UPDATE = [
    "timetable.py", "swaps.py", "preferences.py", "notifications.py"
]

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Add imports if not present
    if "from app.models.user import User" not in content:
        content = re.sub(
            r"(from app.database import get_db)",
            r"\1\nfrom app.models.user import User\nfrom app.api.deps import get_current_active_user",
            content
        )

    # 1. Update GET / read endpoints
    # e.g., def read_departments(..., db: AsyncSession = Depends(get_db))
    # to db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_active_user)
    content = re.sub(
        r"(db:\s*AsyncSession\s*=\s*Depends\(get_db\))(?!\s*,\s*current_user)",
        r"\1, current_user: User = Depends(get_current_active_user)",
        content
    )

    # 2. Add institution_id to all select() statements where deleted_at is checked or bare select
    # select(Department) -> select(Department).where(Department.institution_id == current_user.institution_id)
    # We will just do a regex that finds `select([A-Z][a-zA-Z0-9_]*)` and adds the where clause if it doesn't already have one for institution_id
    
    # Let's find all models used in select
    models = set(re.findall(r"select\((\w+)\)", content))
    for model in models:
        if model in ["User", "Institution", "func"]: continue
        
        # We need to inject .where(Model.institution_id == current_user.institution_id)
        # Find `select(Model)` and replace with `select(Model).where(Model.institution_id == current_user.institution_id)`
        # Make sure not to double add
        pattern = rf"select\({model}\)(?!\.where\({model}\.institution_id)"
        replacement = f"select({model}).where({model}.institution_id == current_user.institution_id)"
        content = re.sub(pattern, replacement, content)
        
        # Also handle select(func.count(Model.id))
        pattern_count = rf"select\(func\.count\({model}\.id\)\)(?!\.where\({model}\.institution_id)"
        replacement_count = f"select(func.count({model}.id)).where({model}.institution_id == current_user.institution_id)"
        content = re.sub(pattern_count, replacement_count, content)

    # 3. Inject institution_id into object creation
    # e.g. db_department = Department(**department.model_dump())
    # to db_department = Department(**department.model_dump(), institution_id=current_user.institution_id)
    for model in models:
        if model in ["User", "Institution", "func"]: continue
        pattern = rf"(\w+)\s*=\s*{model}\(\*\*(.*?)\.model_dump\(\)\)"
        replacement = rf"\1 = {model}(**\2.model_dump(), institution_id=current_user.institution_id)"
        content = re.sub(pattern, replacement, content)

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Updated {filepath}")

for filename in FILES_TO_UPDATE:
    filepath = os.path.join(ENDPOINTS_DIR, filename)
    if os.path.exists(filepath):
        process_file(filepath)
