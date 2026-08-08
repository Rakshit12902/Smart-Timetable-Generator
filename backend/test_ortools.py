from ortools.sat.python import cp_model

model = cp_model.CpModel()
x = {}
x[(1, 0, 0, 1)] = model.NewBoolVar("x_1")
x[(2, 0, 0, 1)] = model.NewBoolVar("x_2")

# Constraint
alloc_ids = [1, 2]
rooms = [1]
d, s = 0, 0
model.AddAtMostOne(
    x[(a_id, d, s, r_id)]
    for a_id in alloc_ids
    for r_id in rooms
    if (a_id, d, s, r_id) in x
)

# Force both to be True (simulate failure)
model.Add(x[(1, 0, 0, 1)] == 1)
model.Add(x[(2, 0, 0, 1)] == 1)

solver = cp_model.CpSolver()
status = solver.Solve(model)
print("Status:", solver.StatusName(status))
