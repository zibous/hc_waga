from dataclasses import dataclass, make_dataclass, field
import ast
import operator
import re
import yaml

# ------------------------------------------------------------
# Automatische Klassen-Erzeugung aus YAML
# ------------------------------------------------------------

def create_device_class(example_dict):
    fields = []
    for key, value in example_dict.items():
        fields.append((key, type(value), field(default=value)))

    # Dynamische Klasse, die BaseDevice erbt
    return make_dataclass(
        "Device",
        fields,
        bases=(BaseDevice,)
    )

# ------------------------------------------------------------
# YAML laden + Klassen erzeugen + Validierung + calc
# ------------------------------------------------------------

def load_devices_from_yaml(path):

    with open(path) as f:
        data = yaml.safe_load(f)

    Device = create_device_class(data["devices"][0])
    instances = [Device(**entry) for entry in data["devices"]]

    # Variablen für calc()
    variables = {inst.device: inst.value for inst in instances}

    # Validierung + calc-Auswertung
    for inst in instances:
        inst.validate()
        inst.evaluate_calc_fields(variables)

    return instances

# -----------------------------
# Sichere Formel-Engine (AST)
# -----------------------------

OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.USub: operator.neg,
}

def eval_expr(node, variables):
    if isinstance(node, ast.Num):
        return node.n
    if isinstance(node, ast.Name):
        if node.id not in variables:
            raise ValueError(f"Unbekannte Variable: {node.id}")
        return variables[node.id]
    if isinstance(node, ast.BinOp):
        return OPS[type(node.op)](
            eval_expr(node.left, variables),
            eval_expr(node.right, variables)
        )
    if isinstance(node, ast.UnaryOp):
        return OPS[type(node.op)](
            eval_expr(node.operand, variables)
        )
    raise ValueError("Ungültiger Ausdruck")

# -----------------------------
# Basisklasse für alle Geräte
# -----------------------------

@dataclass
class BaseDevice:
    device: str = ""
    value: float = 0.0

    def validate(self):
        for key, val in self.__dict__.items():
            if val is None:
                raise ValueError(f"Feld '{key}' darf nicht None sein")
            if isinstance(val, (int, float)) and val != val:
                raise ValueError(f"Feld '{key}' enthält NaN")
        return True

    def evaluate_calc_fields(self, variables):
        for key, val in list(self.__dict__.items()):
            if isinstance(val, str) and val.startswith('calc("'):
                expr = re.findall(r'calc\("(.*)"\)', val)[0]
                tree = ast.parse(expr, mode="eval")
                result = eval_expr(tree.body, variables)
                setattr(self, key, result)

