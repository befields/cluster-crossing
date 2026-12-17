# Facts and sources
Every claim Cluster Crossing shows, with the official page it was checked against and the date (2026-12-16). Simplifications are marked as such.

How it was checked: for every question, (1) the right answer is right, (2) none of the three wrong answers is also arguably right, (3) every claim in the `why` line is accurate. Man pages were read locally (`man <cmd>` on Fedora; the local `dnf` page is DNF5, and `dnf install` behaves the same on RHEL 9's DNF4). docs.redhat.com returned 403 to the fetch tool every time, so OpenShift claims were checked on the upstream OKD docs (docs.okd.io) and redhat.com, and RHEL claims on redhat.com, access.redhat.com and upstream pages. docs.ansible.com returned 429 (rate limited), so Ansible claims were checked on the official source files that docs.ansible.com is built from (github.com/ansible/ansible-documentation and github.com/ansible/ansible-rulebook) and the local Ansible man pages.

## Questions

| id | Claim shown (short) | Verdict (OK / FIX / SIMPLIFICATION) | Source URL(s) opened | Checked |
| --- | --- | --- | --- | --- |
| dnf | `dnf install` installs a package and its dependencies; apt is Debian's; `rpm -qa` lists installed packages | OK | `man dnf` (local), `man rpm` (local: `-a, --all` queries all installed packages) | 2026-12-16 |
| systemctl | systemctl asks systemd to start/stop/restart services; journalctl reads logs; ps lists processes | OK | `man systemctl`, `man journalctl` (local) | 2026-12-16 |
| journalctl | The journal collects service output; `journalctl -u <unit>` shows a unit's logs | OK | `man journalctl` (local: `-u, --unit=UNIT` "Show messages for the specified systemd unit") | 2026-12-16 |
| chmod | chmod sets read/write/execute bits; chown changes the owner | OK | `man chmod`, `man chown` (local) | 2026-12-16 |
| grep | grep prints lines that match a pattern; find looks for files | OK | `man grep` (local) | 2026-12-16 |
| sudo | sudo runs one command as root and records it | OK | `man sudo`, `man sudoers` (local: sudoers logs successful and failed attempts by default, `log_allowed` on by default) | 2026-12-16 |
| ctrlc | Ctrl+C sends an interrupt asking the program to stop; Ctrl+Z only pauses (stops) it, still holding files and ports | OK | `man 7 signal` (local: SIGINT "Interrupt from keyboard", SIGTSTP "Stop typed at terminal"), `man bash` JOB CONTROL (local: ^C sends SIGINT; ^Z "stops that process and returns control to bash") | 2026-12-16 |
| lsa | `ls -a` shows dot files, hidden by default | OK | `man ls` (local: "do not ignore entries starting with .") | 2026-12-16 |
| etc | /etc holds system-wide configuration; /var holds changing data such as logs | OK | `man hier` (local: /etc "configuration files which are local to the machine"; /var "files which may change in size, such as spool and log files") | 2026-12-16 |
| enable | start runs now only; enable starts at boot; `enable --now` does both | OK | `man systemctl` (local: enable "does not have the effect of also starting"; `--now` also starts) | 2026-12-16 |
| selinux | SELinux is mandatory access control; a hijacked web server can't read files "outside its own type", even as root | FIXED (wording replaced, see below) | https://www.redhat.com/en/topics/linux/what-is-selinux ; https://github.com/SELinuxProject/selinux-notebook/blob/main/src/mac.md | 2026-12-16 |
| firewallcmd | firewall-cmd changes firewalld zones; without `--permanent` the change is lost at reload or reboot | OK | `man firewall-cmd` (local: without `--permanent` a change is "only part of the runtime configuration") | 2026-12-16 |
| rpm | RHEL packages are RPMs signed by Red Hat; DNF checks the signature and refuses a tampered package | OK | https://access.redhat.com/security/team/key (Red Hat signs RPMs with GPG keys) ; https://access.redhat.com/articles/433903 (sample redhat.repo shows `gpgcheck = 1`) ; https://dnf.readthedocs.io/en/latest/conf_ref.html (gpgcheck = check signatures; upstream default False, RHEL's repo files set it) ; https://www.redhat.com/en/blog/rhel-security-sha-1-package-signatures-distrusted-rhel-9 (DNF refuses a package that fails the GPG check) | 2026-12-16 |
| kickstart | A Kickstart file answers every installer question so many servers install the same way unattended | OK | https://pykickstart.readthedocs.io/en/latest/kickstart-docs.html (docs.redhat.com "Automatically installing RHEL" returned 403) | 2026-12-16 |
| vim | `:wq` writes then quits; `:q!` quits discarding changes; `:w` saves and stays | OK | Vim's own help, local `/usr/share/vim/vim*/doc/editing.txt` (`:wq` "Write the current file and close the window"; `:q!` "Quit without writing") | 2026-12-16 |
| ss | `ss -ltnp`: -l listening, -t TCP, -n numeric, -p process | OK | `man ss` (local) | 2026-12-16 |
| image | An image is the app plus its files; a container is a running copy; one image starts many containers | OK | https://podman.io/docs ; `man podman` (local) | 2026-12-16 |
| daemonless | Podman starts containers as ordinary child processes, so no always-on root service sits in the background | OK (reworded after the first check: the rootless "so" was dropped) | https://docs.podman.io/en/latest/markdown/podman.1.html ("simple daemonless tool"; most commands run as a regular user) ; https://podman.io/docs | 2026-12-16 |
| containerfile | Each instruction (FROM, RUN, COPY) adds a layer; keep it in Git and anyone can rebuild "exactly the same image" | FIXED (wording replaced, see below) | https://github.com/containers/common/blob/main/docs/Containerfile.5.md ; https://docs.podman.io/en/latest/markdown/podman-build.1.html | 2026-12-16 |
| registry | A registry stores images by name and tag; podman pull downloads, push uploads | OK | https://docs.podman.io/en/latest/markdown/podman-pull.1.html ("copies an image from a registry onto the local machine") ; https://podman.io/docs | 2026-12-16 |
| pod | Kubernetes schedules pods, not bare containers; containers in a pod share one IP and can share storage | OK | https://kubernetes.io/docs/concepts/workloads/pods/ ("smallest deployable units"; "co-located and co-scheduled"; shared IP and volumes) | 2026-12-16 |
| onk8s | OpenShift is Kubernetes plus developer tools, security and lifecycle management | OK | https://www.redhat.com/en/technologies/cloud-computing/openshift/red-hat-openshift-kubernetes ("powered by Kubernetes"; adds developer, security and operations capabilities) | 2026-12-16 |
| oc | oc does what kubectl does and adds OpenShift commands (oc login, oc new-project); kubeadm builds clusters; helm installs charts | OK | https://docs.okd.io/latest/cli_reference/openshift_cli/usage-oc-kubectl.html (oc "offers the same capabilities as the kubectl binary"; built-in login; new-project) ; https://kubernetes.io/docs/reference/setup-tools/kubeadm/ ; https://helm.sh/docs/intro/using_helm/ ; https://minikube.sigs.k8s.io/docs/ | 2026-12-16 |
| secret | Secrets keep sensitive values apart from settings; only base64-encoded unless encryption at rest is on | OK | https://kubernetes.io/docs/concepts/configuration/secret/ (stored unencrypted in etcd by default; `data` values are base64; ConfigMap is for non-confidential data) ; https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/ | 2026-12-16 |
| replicas | A Deployment keeps as many pods as `replicas` asks for; more containers in one pod is still one copy | OK | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ ; https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/ | 2026-12-16 |
| route | A Service gives one stable address inside the cluster; a Route publishes it at a hostname reachable from outside | SIMPLIFICATION | https://docs.okd.io/latest/rest_api/network_apis/route-route-openshift-io-v1.html (expose services "via a public DNS entry") ; https://kubernetes.io/docs/concepts/services-networking/service/ | 2026-12-16 |
| project | A project is a namespace with extra metadata; quotas and access rights are set per project | OK | https://docs.okd.io/latest/rest_api/project_apis/project-project-openshift-io-v1.html ("an alternative representation of a Kubernetes namespace"; members, resource quota, security controls) ; https://docs.okd.io/latest/applications/projects/working-with-projects.html | 2026-12-16 |
| podnet | Containers in a pod share one IP and talk over localhost; a sidecar goes in the app's pod | OK | https://kubernetes.io/docs/concepts/workloads/pods/ (Pod networking: shared network namespace, localhost) ; https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/ | 2026-12-16 |
| rootless | A normal user starts it; someone who breaks out lands as an ordinary user, not root | OK | https://developers.redhat.com/blog/2020/09/25/rootless-containers-with-podman-the-basics ("the attacker won't gain root privileges on the host") ; https://www.redhat.com/en/blog/rootless-podman-makes-sense ; https://docs.podman.io/en/latest/markdown/podman.1.html | 2026-12-16 |
| selfheal | A Deployment's pod "crashes"; a new pod replaces it; anything kept only in the old pod is gone | FIXED (wording replaced, see below) | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ ; https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/ ; https://kubernetes.io/docs/concepts/storage/volumes/ | 2026-12-16 |
| pvc | A container's own files are thrown away with it; a PVC gets storage that stays when the pod is replaced | OK | https://kubernetes.io/docs/concepts/storage/volumes/ ("On-disk files in a container are ephemeral") ; https://kubernetes.io/docs/concepts/storage/persistent-volumes/ (PV "lifecycle independent of any individual Pod") | 2026-12-16 |
| yaml | Playbooks are written in YAML, readable and reviewable in Git | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/playbook_guide/playbooks_intro.rst ("You express playbooks in YAML format") | 2026-12-16 |
| ssh | Ansible connects over SSH with no agent on the host | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/getting_started/introduction.rst ("Agent-less architecture"; "using SSH with existing OS credentials") | 2026-12-16 |
| inventory | The inventory sorts hosts into groups so a play can target a group | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/inventory_guide/intro_inventory.rst | 2026-12-16 |
| playbookcmd | ansible-playbook runs a playbook; galaxy installs collections; doc shows module help; vault encrypts secrets | OK | `man ansible-playbook`, `man ansible-galaxy` ("manage Ansible roles and collections"), `man ansible-doc`, `man ansible-vault` (local) | 2026-12-16 |
| idempotent | An idempotent task reports ok, not changed, on rerun, so reruns are safe and fix drift | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/reference_appendices/glossary.rst (Idempotency; change commands "not run unless needed") | 2026-12-16 |
| role | A role packs tasks, vars, handlers for one job in a standard layout for reuse | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/playbook_guide/playbooks_reuse_roles.rst ("based on a known file structure"; reuse and share) | 2026-12-16 |
| collection | Collections such as ansible.posix are installed with ansible-galaxy at a set version | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/collections_guide/collections_installing.rst (install, pin and upgrade versions) | 2026-12-16 |
| upstream | A fix accepted upstream reaches everyone; nobody carries a private patch forever | OK | https://www.redhat.com/en/about/open-source/participation-guidelines ("upstream first") ; https://www.redhat.com/en/blog/what-open-source-upstream (fixes upstream benefit every downstream; carrying patches is more work) | 2026-12-16 |
| opensource | The licence decides it (use, study, change, share), not price or hosting | OK | https://opensource.org/osd ("Open source doesn't just mean access to the source code"; free redistribution, source code, derived works) | 2026-12-16 |
| handler | A handler runs only when notified by a task that changed, so a service restarts only on real change | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/playbook_guide/playbooks_handlers.rst ("Handlers are tasks that only run when notified") | 2026-12-16 |
| check | `--check` is a dry run; `--diff` shows lines; `--syntax-check` "only checks the YAML" | OK (reworded: "--syntax-check only checks the playbook syntax") | `man ansible-playbook` (local: `-C, --check` "try to predict some of the changes"; `--syntax-check` "perform a syntax check on the playbook, but do not execute it"; `--list-hosts` and `--step` don't preview) ; https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/playbook_guide/playbooks_checkmode.rst | 2026-12-16 |
| groupvars | group_vars/ applies to every host in the group; host_vars/ to one host | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/inventory_guide/intro_inventory.rst (Organizing host and group variables) | 2026-12-16 |
| eda | A rulebook watches sources (alerts, webhooks) and runs a job when a rule's condition matches | OK | https://github.com/ansible/ansible-rulebook/blob/main/docs/rulebooks.rst (rulesets have sources and rules; actions such as run_playbook, run_job_template) ; https://github.com/ansible/ansible-rulebook/blob/main/docs/sources.rst (eda.builtin.webhook) | 2026-12-16 |
| gpl | Distributing GPL software, changed or not, means offering its source under the GPL; MIT, Apache and BSD let you keep changes closed | OK | https://www.gnu.org/licenses/copyleft.html ("with or without changes, must pass along the freedom") ; https://www.gnu.org/licenses/gpl-faq.html ("if you distribute binaries, you must distribute the complete corresponding source code too") ; https://www.gnu.org/licenses/license-list.html (Expat and Modified BSD: "lax, permissive non-copyleft"; Apache 2.0 listed as a non-copyleft free licence) | 2026-12-16 |

### Notes on the simplifications

- **daemonless** (now reworded, kept for the record): true that Podman is daemonless and can run rootless, but rootless is a separate feature, not a consequence of having no daemon (Docker also offers a rootless mode). Optional sharper wording: "Podman starts containers as ordinary processes with no root service in the background, and it can run them as your own user, so there is no daemon to attack."
- **route**: right answer is right for the OpenShift question. Strictly, a Kubernetes Service of type LoadBalancer can also be reached from outside (some clouds even give it a DNS hostname), and the "inside the cluster" line describes the default ClusterIP type. Fine for a beginner tier.
- **check** (now reworded, kept for the record): `--syntax-check` checks the playbook's syntax and structure, a little more than "the YAML". Check mode also only predicts: modules without check-mode support report nothing. Optional wording: "--check is a dry run: it reports what would change without changing it. Add --diff to see the lines. --syntax-check only checks the playbook parses."

## Fixes applied (2026-12-16)

All three were applied to `web/src/questions.js` with the wording below.

**selinux** (why). "Outside its own type" is not how SELinux works: a web server's process type (httpd_t) reads files of other types (such as httpd_sys_content_t) when policy allows it. Proposed `why`:

SELinux lets each process touch only what its policy allows, so a hijacked web server can't read users' home files, even when it runs as root.

**containerfile** (why). Only RUN, COPY and ADD add filesystem layers (FROM picks the base image). Also, builds are not byte-for-byte reproducible by default: podman-build says two runs of the same build "will ordinarily produce images with different sha256 hashes", and RUN steps can fetch newer packages. Proposed `why`:

Its instructions (FROM, RUN, COPY) are the build steps, and RUN and COPY each add a layer. Keep it in Git and anyone can rebuild the image the same way.

**selfheal** (question text and why). When a container in a Deployment's pod crashes, the kubelet restarts that container inside the same pod (CrashLoopBackOff with backoff). A new pod replaces the old one only when the pod itself is deleted, evicted or its node fails. Proposed question `text`:

A Deployment's pod is deleted or its node fails. What happens next?

Proposed `why` (answers unchanged):

Its ReplicaSet sees one pod short and starts a replacement. Anything kept only in the old pod is gone; a crashed container is just restarted in place.

## Level lines

| Level | Line | Verdict | Source URL(s) opened | Checked |
| --- | --- | --- | --- | --- |
| 1 Linux and RHEL | Goals: "Install software and run a service on RHEL"; "Find logs, text and permissions from the command line" | OK | Covered by the dnf, systemctl, enable, journalctl, grep, chmod rows above | 2026-12-16 |
| 1 Linux and RHEL | canNow: "install software, start a service at boot and find its logs on RHEL." | OK | `man dnf`, `man systemctl` (enable), `man journalctl` (local) | 2026-12-16 |
| 2 Containers and Kubernetes | Goals: "Tell an image from a container, and a pod from a Deployment"; "Say where passwords, settings and data belong in a cluster" | OK | Covered by the image, pod, replicas, secret, pvc rows above | 2026-12-16 |
| 2 Containers and Kubernetes | canNow: "tell an image from a container and say where passwords and data belong in Kubernetes." | OK | https://kubernetes.io/docs/concepts/configuration/secret/ ; https://kubernetes.io/docs/concepts/storage/persistent-volumes/ | 2026-12-16 |
| 3 Ansible and open source | Goals: "Explain how Ansible reaches hosts, and what a playbook, inventory and role are"; "Say what makes software open source and why fixes go upstream" | OK | Covered by the ssh, yaml, inventory, role, opensource, upstream rows above | 2026-12-16 |
| 3 Ansible and open source | canNow: "explain how Ansible manages hosts without an agent, and what an open source licence allows." | OK | https://github.com/ansible/ansible-documentation/blob/devel/docs/docsite/rst/getting_started/introduction.rst ; https://opensource.org/osd | 2026-12-16 |

## Game text outside the questions

| Where | Claim | Verdict | Source | Checked |
| --- | --- | --- | --- | --- |
| Title | "You'll learn the everyday commands and ideas behind Linux, containers, Kubernetes and Ansible: what each one does and why it matters." | OK (describes the question bank) | `web/src/questions.js` | 2026-12-16 |
| End screen | Pod Hopper as the next game: "Red Hat products, the upstream projects behind them and what their tools print" | OK (Pod Hopper's job in the arcade learning standard) | Arcade learning standard v1, "One job per game" | 2026-12-16 |
| End screen | Read more: `man <command>`, kubernetes.io/docs, docs.ansible.com, docs.redhat.com | OK (official documentation sites) | the sites themselves | 2026-12-16 |

Product names (RHEL, OpenShift, Podman, Ansible) appear only as quiz subjects; the game shows no logos, so one file serves the Red Hat and general editions.
