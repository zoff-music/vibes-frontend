"""Fill the Xcode App Intents metadata template from the Linux Swift compiler.

The template contains the static schema for Zoff's dialog actions, a required
URL or search result and an EntityStringQuery. Swift supplies the runtime type
names, text and parameter bindings. Reject changes to that contract rather
than publish actions the OS cannot resolve.
"""
import json
import sys
from pathlib import Path


def localized(text):
    if not isinstance(text, str) or not text:
        raise ValueError("App Intent text must be a nonempty Swift literal")
    return {"alternatives": [], "key": text}


def summary(argument, names):
    value = argument["value"]
    if argument["valueKind"] == "InterpolatedStringLiteral":
        parts = []
        for segment in value["segments"]:
            if segment["valueKind"] == "KeyPath":
                name = segment["value"]["path"].removeprefix("$")
                if name not in names:
                    raise ValueError(f"Unknown App Intent parameter {name}")
                parts.append("${" + name + "}")
            else:
                parts.append(segment["value"])
        value = "".join(parts)
    if not isinstance(value, str) or any("${" + name + "}" not in value for name in names):
        raise ValueError("App Intent summaries must include every parameter")
    return {"wrapper": {"otherParameterIdentifiers": [], "summaryString": {
        "formatString": value, "parameterIdentifiers": names,
    }}}


def action(template, intent):
    props = {p["label"]: p for p in intent["properties"]}
    parameters = []
    for prop in props.values():
        if not prop.get("propertyWrappers"):
            continue
        parameter = template["parameters"][prop["type"]]
        title = prop["value"]["arguments"][0]["value"]
        parameters.append({**parameter, "name": prop["label"], "title": localized(title)})
    name = intent["typeName"].removeprefix("Zoff.")
    argument = props["parameterSummary"]["value"]["arguments"][0]
    return {
        **template["action"],
        "identifier": name,
        "fullyQualifiedTypeName": intent["typeName"],
        "mangledTypeName": intent["mangledTypeName"],
        "mangledTypeNameV2": intent["mangledTypeName"],
        "title": localized(props["title"]["value"]),
        "descriptionMetadata": {
            "descriptionText": localized(props["description"]["value"]), "searchKeywords": [],
        },
        "parameters": parameters,
        "actionConfiguration": {"actionSummary": summary(argument, [p["name"] for p in parameters])},
    }


def generate(constants, output):
    template = json.loads(Path(__file__).with_name("metadata-template.json").read_text())
    types = {item["typeName"]: item for item in json.loads(constants.read_text())}
    actions = {}
    for item in types.values():
        if "AppIntents.AppIntent" in item["conformances"]:
            entry = action(template, item)
            actions[entry["identifier"]] = entry
    if set(actions) != {"SearchAndAddInZoff", "AddLinkToZoff", "SkipInZoff"}:
        raise ValueError("Unexpected set of Zoff App Intents")

    entity = template["entity"]
    query = template["query"]
    item = types[entity["fullyQualifiedTypeName"]]
    search = types[query["fullyQualifiedIdentifier"]]
    props = {p["label"]: p for p in item["properties"]}
    if (props["defaultQuery"]["type"] != search["typeName"]
            or "AppIntents.EntityStringQuery" not in search["conformances"]):
        raise ValueError("The song or video parameter needs the Zoff search query")
    label = localized(props["typeDisplayRepresentation"]["value"]["arguments"][0]["value"])
    entity.update(mangledTypeName=item["mangledTypeName"], displayTypeName=label, numericFormatTypeName=label)
    query.update(mangledTypeName=search["mangledTypeName"])
    catalog = {**template["catalog"], "actions": actions,
               "entities": {entity["typeName"]: entity}, "queries": {query["identifier"]: query}}
    output.mkdir(parents=True, exist_ok=True)
    (output / "extract.actionsdata").write_text(json.dumps(catalog, sort_keys=True, separators=(",", ":")))
    (output / "version.json").write_text(json.dumps(template["version"], indent=2, separators=(",", " : ")))


if __name__ == "__main__":
    generate(Path(sys.argv[1]), Path(sys.argv[2]))
