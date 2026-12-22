import os
from registry_client import breg

header = open(os.environ["OFFICER_FILE"]).read().strip()
client = breg.BaseRegistryClient(
    base_url=os.environ["REGISTRY_URL"],
    authorization={"static": header.removeprefix("Authorization: Bearer ")},
)

licences = client.list_records("licences")["value"]["items"]
for item in licences:
    print(item["domainData"]["reference"], item["domainData"]["status"])

licence = next((item for item in licences if item["domainData"]["status"] == "suspended"), None)
if not licence:
    raise SystemExit

contract = client.registry_contract("officer")
draft = client.start_proposal(
    contract.select_action("reinstate-licence", "officer"),
    {"licence": licence["recordId"], "reason": "Outstanding fees paid"},
    f"reinstate-{licence['recordId']}-{licence['revisionId']}",  # one proposal per revision
)
submit = client.prepare_proposal(draft, "submit", {}, f"submit-{draft.identifier}")
proposal = client.execute_proposal(submit)
print("proposal", proposal.identifier, proposal.document["state"])
