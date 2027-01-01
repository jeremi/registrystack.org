import os
from pathlib import Path

from registry_client import breg

header = Path(os.environ["OFFICER_FILE"]).read_text().strip()
token = header.removeprefix("Authorization: Bearer ")
client = breg.BaseRegistryClient(
    base_url=os.environ["REGISTRY_URL"],
    authorization={"static": token},
)

items = client.list_records("licences")["value"]["items"]
suspended = []
for item in items:
    data = item["domainData"]
    print(data["reference"], data["status"])
    if data["status"] == "suspended":
        suspended.append(item)
if not suspended:
    raise SystemExit

record = suspended[0]["recordId"]
revision = suspended[0]["revisionId"]
contract = client.registry_contract("officer")
draft = client.start_proposal(
    contract.select_action("reinstate-licence", "officer"),
    {"licence": record, "reason": "Outstanding fees paid"},
    # The key allows one proposal for each revision of the licence.
    f"reinstate-{record}-{revision}",
)
submit = client.prepare_proposal(
    draft, "submit", {}, f"submit-{draft.identifier}"
)
proposal = client.execute_proposal(submit)
print("proposal", proposal.identifier, proposal.document["state"])
