from app.models.user import RoleEnum
role = RoleEnum.SUPER_ADMIN
print(getattr(role, 'value', role) != 'SUPER_ADMIN')
print(role != 'SUPER_ADMIN')
