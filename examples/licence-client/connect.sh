# In the folder of the running project: source ../licence-client/connect.sh
run=$(rstack dev status . --format json | jq -r '.runs[0].run_id')
export REGISTRY_URL=$(rstack dev status "$run" --format json | jq -r .products.breg)
export OFFICER_FILE=$(rstack dev token "$run" --as officer --format json | jq -r '.credentials[] | select(.product == "breg").header_file')
