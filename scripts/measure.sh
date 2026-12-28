nproc; grep -m1 "model name" /proc/cpuinfo; free -g | head -2
one() { # label, script, flags, parts
  read -r _ u n s i w q sq st _ < /proc/stat; b0=$((u+n+s+q+sq+st)); t0=$((b0+i+w)); from=$(date +%s.%N)
  FLAGS="$3" node "scripts/$2" --screenshots $4 2>&1 | while IFS= read -r line; do echo "$1 $(date +%s.%N | cut -c6-14) $line"; done | grep -aE "PASS|FAIL|Error" | sed "s/^/LINE /"
  to=$(date +%s.%N); read -r _ u n s i w q sq st _ < /proc/stat; b1=$((u+n+s+q+sq+st)); t1=$((b1+i+w))
  echo "TOTAL $1 $(echo "$to - $from" | bc) cpu $(( (b1-b0)*100/(t1-t0) ))% steal $st"
}
for round in 1 2 3; do
  one v0 v0.mjs ""
  one v1 v1.mjs ""
  one v1gpu v1.mjs "--disable-gpu"
done
one pages-alone v1.mjs "" pages
one components-alone v1.mjs "" components
