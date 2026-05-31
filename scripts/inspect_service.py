# inspect_service.py
import ast

def analyze_analysis_service(file_path):
    with open(file_path, "r", encoding="utf-8") as f:
        node = ast.parse(f.read())

    print("=" * 80)
    print(f"📊 ARCHITEKTUR-ANALYSE FÜR: {file_path}")
    print("=" * 80)

    for top_node in node.body:
        if isinstance(top_node, ast.ClassDef) and top_node.name == "DashboardAnalysisService":
            for method in top_node.body:
                if not isinstance(method, ast.FunctionDef):
                    continue

                # 1. Parameter sammeln
                params = []
                for arg in method.args.args:
                    if arg.arg != "self":
                        annotation = ""
                        if arg.annotation:
                            annotation = f": {ast.unparse(arg.annotation)}"
                        params.append(f"{arg.arg}{annotation}")
                params_str = ", ".join(params)

                print(f"\n🔹 METHODE: {method.name}({params_str})")

                # 2. Interne Aufrufe und Dictionary-Keys (Rückgabewerte) analysieren
                internal_calls = set()
                returned_keys = set()

                for sub_node in ast.walk(method):
                    # Interne Methodenaufrufe finden (z.B. self._enrich...)
                    if isinstance(sub_node, ast.Call):
                        if isinstance(sub_node.func, ast.Attribute):
                            if isinstance(sub_node.func.value, ast.Name) and sub_node.func.value.id == "self":
                                internal_calls.add(sub_node.func.attr)
                            elif isinstance(sub_node.func.value, ast.Attribute) and sub_node.func.value.attr == "repo":
                                internal_calls.add(f"repo.{sub_node.func.attr}")

                    # Rückgabe-Strukturen analysieren (Dict-Keys finden)
                    if isinstance(sub_node, ast.Dict):
                        for key in sub_node.keys:
                            if isinstance(key, ast.Constant):
                                returned_keys.add(key.value)

                # 3. Strukturierte Ausgabe
                if internal_calls:
                    print("  ├── 🔄 Ruft intern auf:  " + ", ".join(sorted(internal_calls)))
                else:
                    print("  ├── 🔄 Ruft intern auf:  [Keine Abhängigkeiten / Autark]")

                if returned_keys:
                    print("  └── 📦 Liefert Daten-Keys: " + ", ".join(sorted([f"'{k}'" for k in returned_keys])))
                else:
                    # Prüfen, ob eine Liste oder ein transformiertes Objekt zurückgegeben wird
                    has_return = any(isinstance(n, ast.Return) for n in ast.walk(method))
                    print("  └── 📦 Liefert Daten-Keys: " + ("[Liste / Objekt / Transformierte Zeile]" if has_return else "[Nichts / Void]"))

    print("\n" + "=" * 80)

if __name__ == "__main__":
    analyze_analysis_service("../app/services/analysis.py")
