// 52 multiple-choice questions; answers[0] is the right one (shuffled when asked).
export const QUESTIONS = [
 {
  "topic": "RHEL",
  "text": "Which command installs a package on RHEL 9?",
  "answers": [
   "dnf install",
   "apt install",
   "brew install",
   "pkg add"
  ],
  "why": "RHEL uses DNF to install and update RPM packages: dnf install <name>."
 },
 {
  "topic": "RHEL",
  "text": "Which tool starts, stops and enables services?",
  "answers": [
   "systemctl",
   "launchctl",
   "taskmgr",
   "servicectl"
  ],
  "why": "systemd services are managed with systemctl (start, stop, enable, status)."
 },
 {
  "topic": "RHEL",
  "text": "Which command shows the current SELinux mode?",
  "answers": [
   "getenforce",
   "uname -a",
   "df -h",
   "lsblk"
  ],
  "why": "getenforce prints Enforcing, Permissive or Disabled."
 },
 {
  "topic": "RHEL",
  "text": "What does SELinux add to Linux?",
  "answers": [
   "Mandatory access control",
   "Disk quotas",
   "Faster boot",
   "A new desktop"
  ],
  "why": "SELinux labels processes and files and enforces mandatory access control policies."
 },
 {
  "topic": "RHEL",
  "text": "RHEL software packages use which format?",
  "answers": [
   "RPM",
   ".deb",
   "MSI",
   "DMG"
  ],
  "why": "RHEL packages are RPMs, installed and resolved by DNF."
 },
 {
  "topic": "RHEL",
  "text": "Which command reads the systemd journal logs?",
  "answers": [
   "journalctl",
   "logcat",
   "eventvwr",
   "tail -journal"
  ],
  "why": "journalctl queries logs collected by systemd-journald."
 },
 {
  "topic": "RHEL",
  "text": "Which browser-based tool manages RHEL servers?",
  "answers": [
   "Cockpit",
   "Kibana",
   "Jenkins",
   "Grafana"
  ],
  "why": "The RHEL web console is based on Cockpit."
 },
 {
  "topic": "RHEL",
  "text": "Which community distro is the upstream of RHEL?",
  "answers": [
   "Fedora",
   "Ubuntu",
   "Arch Linux",
   "Gentoo"
  ],
  "why": "Innovation flows Fedora -> CentOS Stream -> RHEL."
 },
 {
  "topic": "RHEL",
  "text": "Which command-line tool configures firewalld?",
  "answers": [
   "firewall-cmd",
   "netsh",
   "fwctl",
   "ipconfig"
  ],
  "why": "firewall-cmd adds services, ports and zones to firewalld."
 },
 {
  "topic": "RHEL",
  "text": "Kickstart files are used to...",
  "answers": [
   "Automate RHEL installs",
   "Speed up the CPU",
   "Encrypt email",
   "Start containers"
  ],
  "why": "A Kickstart file answers the installer's questions so installs run unattended."
 },
 {
  "topic": "RHEL",
  "text": "Red Hat Insights helps you...",
  "answers": [
   "Spot risks proactively",
   "Write Python code",
   "Design logos",
   "Host websites"
  ],
  "why": "Insights analyzes systems and flags security, performance and stability risks."
 },
 {
  "topic": "RHEL",
  "text": "Which tool patches and manages many RHEL hosts?",
  "answers": [
   "Red Hat Satellite",
   "Red Hat Quay",
   "Podman Desktop",
   "Argo CD"
  ],
  "why": "Satellite handles content, patching and provisioning at scale."
 },
 {
  "topic": "Linux",
  "text": "What does 'ls -a' also show?",
  "answers": [
   "Hidden dot files",
   "Only folders",
   "Disk usage",
   "Open ports"
  ],
  "why": "The -a flag includes entries starting with a dot."
 },
 {
  "topic": "Linux",
  "text": "What is grep used for?",
  "answers": [
   "Searching text",
   "Compressing files",
   "Mounting disks",
   "Editing images"
  ],
  "why": "grep prints lines that match a pattern."
 },
 {
  "topic": "Linux",
  "text": "In vim, how do you save and quit?",
  "answers": [
   ":wq",
   ":q!",
   "Ctrl+Q",
   "exit"
  ],
  "why": ":wq writes the file and quits; :q! quits without saving."
 },
 {
  "topic": "Linux",
  "text": "Which key combo stops a running command?",
  "answers": [
   "Ctrl+C",
   "Ctrl+V",
   "Ctrl+S",
   "Alt+F4"
  ],
  "why": "Ctrl+C sends SIGINT to the foreground process."
 },
 {
  "topic": "Linux",
  "text": "Which command changes file permissions?",
  "answers": [
   "chmod",
   "chown",
   "mkdir",
   "touch"
  ],
  "why": "chmod changes permissions; chown changes the owner."
 },
 {
  "topic": "Linux",
  "text": "Run one command as root with...",
  "answers": [
   "sudo",
   "pwd",
   "whoami",
   "echo"
  ],
  "why": "sudo runs a single command with elevated privileges."
 },
 {
  "topic": "Linux",
  "text": "Who started the Linux kernel in 1991?",
  "answers": [
   "Linus Torvalds",
   "Ada Lovelace",
   "Guido van Rossum",
   "Grace Hopper"
  ],
  "why": "Linus Torvalds announced Linux in 1991."
 },
 {
  "topic": "Containers",
  "text": "What makes Podman different from many engines?",
  "answers": [
   "It needs no daemon",
   "Windows only",
   "Must run as root",
   "Runs only VMs"
  ],
  "why": "Podman is daemonless and can run rootless containers."
 },
 {
  "topic": "Containers",
  "text": "Which Podman command lists running containers?",
  "answers": [
   "podman ps",
   "podman pull",
   "podman build",
   "podman login"
  ],
  "why": "podman ps shows running containers; add -a for all."
 },
 {
  "topic": "Containers",
  "text": "Which tool builds OCI images without a daemon?",
  "answers": [
   "Buildah",
   "Skopeo",
   "Cockpit",
   "Satellite"
  ],
  "why": "Buildah builds images; Skopeo copies and inspects them."
 },
 {
  "topic": "Containers",
  "text": "Skopeo is used to...",
  "answers": [
   "Copy and inspect images",
   "Build VMs",
   "Write playbooks",
   "Monitor CPUs"
  ],
  "why": "Skopeo works with images in registries without pulling them locally."
 },
 {
  "topic": "Containers",
  "text": "Red Hat's freely redistributable base images?",
  "answers": [
   "UBI",
   "AMI",
   "ISO",
   "OVA"
  ],
  "why": "Universal Base Images (UBI) can be shared freely and run anywhere."
 },
 {
  "topic": "Containers",
  "text": "A Containerfile is...",
  "answers": [
   "An image build recipe",
   "A log file",
   "A disk partition",
   "A network config"
  ],
  "why": "A Containerfile (Dockerfile format) lists the steps to build an image."
 },
 {
  "topic": "Containers",
  "text": "Containers in one Podman pod share their...",
  "answers": [
   "Network namespace",
   "Kernel version only",
   "Password",
   "Hard drive"
  ],
  "why": "Pods group containers that share a network namespace, like Kubernetes pods."
 },
 {
  "topic": "Containers",
  "text": "Red Hat's container registry product is...",
  "answers": [
   "Red Hat Quay",
   "Red Hat Satellite",
   "Red Hat Insights",
   "Cockpit"
  ],
  "why": "Quay stores, scans and distributes container images."
 },
 {
  "topic": "OpenShift",
  "text": "OpenShift is built on top of...",
  "answers": [
   "Kubernetes",
   "Hadoop",
   "Mesos",
   "Excel"
  ],
  "why": "OpenShift is an enterprise Kubernetes platform."
 },
 {
  "topic": "OpenShift",
  "text": "What is the OpenShift command-line tool?",
  "answers": [
   "oc",
   "os",
   "kc",
   "rh"
  ],
  "why": "oc is the OpenShift CLI; it includes kubectl features."
 },
 {
  "topic": "OpenShift",
  "text": "Smallest deployable unit in Kubernetes?",
  "answers": [
   "Pod",
   "Node",
   "Cluster",
   "Route"
  ],
  "why": "A pod is one or more containers scheduled together."
 },
 {
  "topic": "OpenShift",
  "text": "Which object exposes a service at a hostname?",
  "answers": [
   "Route",
   "Secret",
   "ConfigMap",
   "PVC"
  ],
  "why": "An OpenShift Route publishes a service at an external hostname."
 },
 {
  "topic": "OpenShift",
  "text": "OpenShift 4 control plane nodes run...",
  "answers": [
   "RHEL CoreOS",
   "Windows Server",
   "FreeBSD",
   "Alpine Linux"
  ],
  "why": "RHEL CoreOS is the immutable OS managed by the cluster."
 },
 {
  "topic": "OpenShift",
  "text": "Source-to-Image (S2I) does what?",
  "answers": [
   "Builds images from code",
   "Deletes old pods",
   "Encrypts secrets",
   "Adds nodes"
  ],
  "why": "S2I injects source code into a builder image to produce a runnable image."
 },
 {
  "topic": "OpenShift",
  "text": "Where should you store a password in Kubernetes?",
  "answers": [
   "Secret",
   "ConfigMap",
   "Route",
   "Label"
  ],
  "why": "Secrets hold sensitive data; ConfigMaps hold plain config."
 },
 {
  "topic": "OpenShift",
  "text": "A team's isolated space in OpenShift is a...",
  "answers": [
   "Project",
   "Playbook",
   "Repo",
   "Volume"
  ],
  "why": "An OpenShift project is a Kubernetes namespace with extra annotations."
 },
 {
  "topic": "OpenShift",
  "text": "Kubernetes Operators automate...",
  "answers": [
   "App lifecycle tasks",
   "BIOS updates",
   "Email replies",
   "Spreadsheets"
  ],
  "why": "Operators encode install, upgrade and day-2 operations as software."
 },
 {
  "topic": "OpenShift",
  "text": "Which runs VMs next to containers on OpenShift?",
  "answers": [
   "OpenShift Virtualization",
   "Podman Desktop",
   "Red Hat Quay",
   "Skopeo"
  ],
  "why": "OpenShift Virtualization (based on KubeVirt) runs VMs as cluster workloads."
 },
 {
  "topic": "OpenShift",
  "text": "OpenShift GitOps is based on...",
  "answers": [
   "Argo CD",
   "Nagios",
   "FTP",
   "Cron"
  ],
  "why": "OpenShift GitOps syncs cluster state from Git using Argo CD."
 },
 {
  "topic": "OpenShift",
  "text": "OpenShift Pipelines is based on...",
  "answers": [
   "Tekton",
   "Make",
   "Gradle",
   "Cron"
  ],
  "why": "OpenShift Pipelines runs cloud-native CI/CD with Tekton."
 },
 {
  "topic": "OpenShift",
  "text": "Which platform builds and serves AI models on OpenShift?",
  "answers": [
   "OpenShift AI",
   "Cockpit",
   "Satellite",
   "Skopeo"
  ],
  "why": "Red Hat OpenShift AI provides tools to train, tune and serve models."
 },
 {
  "topic": "OpenShift",
  "text": "Running more copies of an app is called...",
  "answers": [
   "Scaling replicas",
   "Rebasing",
   "Forking",
   "Tainting"
  ],
  "why": "Scale a Deployment's replicas to run more pods."
 },
 {
  "topic": "Ansible",
  "text": "Ansible playbooks are written in...",
  "answers": [
   "YAML",
   "XML",
   "C++",
   "Assembly"
  ],
  "why": "Playbooks are human-readable YAML."
 },
 {
  "topic": "Ansible",
  "text": "Ansible reaches Linux hosts mostly over...",
  "answers": [
   "SSH",
   "Telnet",
   "Bluetooth",
   "FTP"
  ],
  "why": "Ansible is agentless and uses SSH for Linux hosts."
 },
 {
  "topic": "Ansible",
  "text": "Do managed nodes need an Ansible agent?",
  "answers": [
   "No, it's agentless",
   "Yes, always",
   "Only on Linux",
   "Only on Macs"
  ],
  "why": "Nothing extra runs on managed nodes; Ansible pushes modules over SSH/WinRM."
 },
 {
  "topic": "Ansible",
  "text": "The list of hosts Ansible manages is the...",
  "answers": [
   "Inventory",
   "Manifest",
   "Registry",
   "Kickstart"
  ],
  "why": "An inventory groups hosts and their variables."
 },
 {
  "topic": "Ansible",
  "text": "A reusable bundle of tasks, vars and handlers?",
  "answers": [
   "Role",
   "Pod",
   "Route",
   "Image"
  ],
  "why": "Roles package automation so it can be shared and reused."
 },
 {
  "topic": "Ansible",
  "text": "Which command runs a playbook?",
  "answers": [
   "ansible-playbook",
   "ansible-run",
   "play-ansible",
   "ansible-go"
  ],
  "why": "ansible-playbook site.yml runs a playbook."
 },
 {
  "topic": "Ansible",
  "text": "Same result no matter how often it runs?",
  "answers": [
   "Idempotency",
   "Latency",
   "Recursion",
   "Entropy"
  ],
  "why": "Idempotent tasks only change things when needed."
 },
 {
  "topic": "Ansible",
  "text": "Shareable packages of roles and modules are...",
  "answers": [
   "Collections",
   "Clusters",
   "Containers",
   "Commits"
  ],
  "why": "Ansible Content Collections bundle modules, roles and plugins."
 },
 {
  "topic": "Ansible",
  "text": "Event-Driven Ansible reacts to...",
  "answers": [
   "Events from sources",
   "Only mouse clicks",
   "Printer jams",
   "Nothing"
  ],
  "why": "Rulebooks match events (alerts, webhooks) and trigger automation."
 },
 {
  "topic": "Open Source",
  "text": "Which license is 'copyleft'?",
  "answers": [
   "GPL",
   "MIT",
   "BSD",
   "Apache 2.0"
  ],
  "why": "The GPL requires sharing source when you distribute changes."
 },
 {
  "topic": "Open Source",
  "text": "Upstream first means...",
  "answers": [
   "Contribute to the project",
   "Fork and hide it",
   "Buy a license",
   "Avoid updates"
  ],
  "why": "Fixes go to the community project first so everyone benefits."
 }
];
