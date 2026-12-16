using System.Collections.Generic;
using UnityEngine;

public class Question
{
    public string topic;
    public string text;
    public string[] answers; // answers[0] is correct in the source table
    public string why;
}

// Shuffled answer view used by one crossing.
public class AskedQuestion
{
    public Question q;
    public string[] answers = new string[4];
    public int correct;
}

public static class Questions
{
    static Question Q(string topic, string text, string a, string b, string c, string d, string why)
        => new Question { topic = topic, text = text, answers = new[] { a, b, c, d }, why = why };

    public static readonly List<Question> All = new List<Question>
    {
        // ---- Linux / RHEL
        Q("RHEL", "Which command installs a package on RHEL 9?", "dnf install", "apt install", "brew install", "pkg add", "RHEL uses DNF to install and update RPM packages: dnf install <name>."),
        Q("RHEL", "Which tool starts, stops and enables services?", "systemctl", "launchctl", "taskmgr", "servicectl", "systemd services are managed with systemctl (start, stop, enable, status)."),
        Q("RHEL", "Which command shows the current SELinux mode?", "getenforce", "uname -a", "df -h", "lsblk", "getenforce prints Enforcing, Permissive or Disabled."),
        Q("RHEL", "What does SELinux add to Linux?", "Mandatory access control", "Disk quotas", "Faster boot", "A new desktop", "SELinux labels processes and files and enforces mandatory access control policies."),
        Q("RHEL", "RHEL software packages use which format?", "RPM", ".deb", "MSI", "DMG", "RHEL packages are RPMs, installed and resolved by DNF."),
        Q("RHEL", "Which command reads the systemd journal logs?", "journalctl", "logcat", "eventvwr", "tail -journal", "journalctl queries logs collected by systemd-journald."),
        Q("RHEL", "Which browser-based tool manages RHEL servers?", "Cockpit", "Kibana", "Jenkins", "Grafana", "The RHEL web console is based on Cockpit."),
        Q("RHEL", "Which community distro is the upstream of RHEL?", "Fedora", "Ubuntu", "Arch Linux", "Gentoo", "Innovation flows Fedora -> CentOS Stream -> RHEL."),
        Q("RHEL", "Which command-line tool configures firewalld?", "firewall-cmd", "netsh", "fwctl", "ipconfig", "firewall-cmd adds services, ports and zones to firewalld."),
        Q("RHEL", "Kickstart files are used to...", "Automate RHEL installs", "Speed up the CPU", "Encrypt email", "Start containers", "A Kickstart file answers the installer's questions so installs run unattended."),
        Q("RHEL", "Red Hat Insights helps you...", "Spot risks proactively", "Write Python code", "Design logos", "Host websites", "Insights analyzes systems and flags security, performance and stability risks."),
        Q("RHEL", "Which tool patches and manages many RHEL hosts?", "Red Hat Satellite", "Red Hat Quay", "Podman Desktop", "Argo CD", "Satellite handles content, patching and provisioning at scale."),
        Q("Linux", "What does 'ls -a' also show?", "Hidden dot files", "Only folders", "Disk usage", "Open ports", "The -a flag includes entries starting with a dot."),
        Q("Linux", "What is grep used for?", "Searching text", "Compressing files", "Mounting disks", "Editing images", "grep prints lines that match a pattern."),
        Q("Linux", "In vim, how do you save and quit?", ":wq", ":q!", "Ctrl+Q", "exit", ":wq writes the file and quits; :q! quits without saving."),
        Q("Linux", "Which key combo stops a running command?", "Ctrl+C", "Ctrl+V", "Ctrl+S", "Alt+F4", "Ctrl+C sends SIGINT to the foreground process."),
        Q("Linux", "Which command changes file permissions?", "chmod", "chown", "mkdir", "touch", "chmod changes permissions; chown changes the owner."),
        Q("Linux", "Run one command as root with...", "sudo", "pwd", "whoami", "echo", "sudo runs a single command with elevated privileges."),
        Q("Linux", "Who started the Linux kernel in 1991?", "Linus Torvalds", "Ada Lovelace", "Guido van Rossum", "Grace Hopper", "Linus Torvalds announced Linux in 1991."),

        // ---- Containers
        Q("Containers", "What makes Podman different from many engines?", "It needs no daemon", "Windows only", "Must run as root", "Runs only VMs", "Podman is daemonless and can run rootless containers."),
        Q("Containers", "Which Podman command lists running containers?", "podman ps", "podman pull", "podman build", "podman login", "podman ps shows running containers; add -a for all."),
        Q("Containers", "Which tool builds OCI images without a daemon?", "Buildah", "Skopeo", "Cockpit", "Satellite", "Buildah builds images; Skopeo copies and inspects them."),
        Q("Containers", "Skopeo is used to...", "Copy and inspect images", "Build VMs", "Write playbooks", "Monitor CPUs", "Skopeo works with images in registries without pulling them locally."),
        Q("Containers", "Red Hat's freely redistributable base images?", "UBI", "AMI", "ISO", "OVA", "Universal Base Images (UBI) can be shared freely and run anywhere."),
        Q("Containers", "A Containerfile is...", "An image build recipe", "A log file", "A disk partition", "A network config", "A Containerfile (Dockerfile format) lists the steps to build an image."),
        Q("Containers", "Containers in one Podman pod share their...", "Network namespace", "Kernel version only", "Password", "Hard drive", "Pods group containers that share a network namespace, like Kubernetes pods."),
        Q("Containers", "Red Hat's container registry product is...", "Red Hat Quay", "Red Hat Satellite", "Red Hat Insights", "Cockpit", "Quay stores, scans and distributes container images."),

        // ---- OpenShift / Kubernetes
        Q("OpenShift", "OpenShift is built on top of...", "Kubernetes", "Hadoop", "Mesos", "Excel", "OpenShift is an enterprise Kubernetes platform."),
        Q("OpenShift", "What is the OpenShift command-line tool?", "oc", "os", "kc", "rh", "oc is the OpenShift CLI; it includes kubectl features."),
        Q("OpenShift", "Smallest deployable unit in Kubernetes?", "Pod", "Node", "Cluster", "Route", "A pod is one or more containers scheduled together."),
        Q("OpenShift", "Which object exposes a service at a hostname?", "Route", "Secret", "ConfigMap", "PVC", "An OpenShift Route publishes a service at an external hostname."),
        Q("OpenShift", "OpenShift 4 control plane nodes run...", "RHEL CoreOS", "Windows Server", "FreeBSD", "Alpine Linux", "RHEL CoreOS is the immutable OS managed by the cluster."),
        Q("OpenShift", "Source-to-Image (S2I) does what?", "Builds images from code", "Deletes old pods", "Encrypts secrets", "Adds nodes", "S2I injects source code into a builder image to produce a runnable image."),
        Q("OpenShift", "Where should you store a password in Kubernetes?", "Secret", "ConfigMap", "Route", "Label", "Secrets hold sensitive data; ConfigMaps hold plain config."),
        Q("OpenShift", "A team's isolated space in OpenShift is a...", "Project", "Playbook", "Repo", "Volume", "An OpenShift project is a Kubernetes namespace with extra annotations."),
        Q("OpenShift", "Kubernetes Operators automate...", "App lifecycle tasks", "BIOS updates", "Email replies", "Spreadsheets", "Operators encode install, upgrade and day-2 operations as software."),
        Q("OpenShift", "Which runs VMs next to containers on OpenShift?", "OpenShift Virtualization", "Podman Desktop", "Red Hat Quay", "Skopeo", "OpenShift Virtualization (based on KubeVirt) runs VMs as cluster workloads."),
        Q("OpenShift", "OpenShift GitOps is based on...", "Argo CD", "Nagios", "FTP", "Cron", "OpenShift GitOps syncs cluster state from Git using Argo CD."),
        Q("OpenShift", "OpenShift Pipelines is based on...", "Tekton", "Make", "Gradle", "Cron", "OpenShift Pipelines runs cloud-native CI/CD with Tekton."),
        Q("OpenShift", "Which platform builds and serves AI models on OpenShift?", "OpenShift AI", "Cockpit", "Satellite", "Skopeo", "Red Hat OpenShift AI provides tools to train, tune and serve models."),
        Q("OpenShift", "Running more copies of an app is called...", "Scaling replicas", "Rebasing", "Forking", "Tainting", "Scale a Deployment's replicas to run more pods."),

        // ---- Ansible
        Q("Ansible", "Ansible playbooks are written in...", "YAML", "XML", "C++", "Assembly", "Playbooks are human-readable YAML."),
        Q("Ansible", "Ansible reaches Linux hosts mostly over...", "SSH", "Telnet", "Bluetooth", "FTP", "Ansible is agentless and uses SSH for Linux hosts."),
        Q("Ansible", "Do managed nodes need an Ansible agent?", "No, it's agentless", "Yes, always", "Only on Linux", "Only on Macs", "Nothing extra runs on managed nodes; Ansible pushes modules over SSH/WinRM."),
        Q("Ansible", "The list of hosts Ansible manages is the...", "Inventory", "Manifest", "Registry", "Kickstart", "An inventory groups hosts and their variables."),
        Q("Ansible", "A reusable bundle of tasks, vars and handlers?", "Role", "Pod", "Route", "Image", "Roles package automation so it can be shared and reused."),
        Q("Ansible", "Which command runs a playbook?", "ansible-playbook", "ansible-run", "play-ansible", "ansible-go", "ansible-playbook site.yml runs a playbook."),
        Q("Ansible", "Same result no matter how often it runs?", "Idempotency", "Latency", "Recursion", "Entropy", "Idempotent tasks only change things when needed."),
        Q("Ansible", "Shareable packages of roles and modules are...", "Collections", "Clusters", "Containers", "Commits", "Ansible Content Collections bundle modules, roles and plugins."),
        Q("Ansible", "Event-Driven Ansible reacts to...", "Events from sources", "Only mouse clicks", "Printer jams", "Nothing", "Rulebooks match events (alerts, webhooks) and trigger automation."),

        // ---- Open source
        Q("Open Source", "Which license is 'copyleft'?", "GPL", "MIT", "BSD", "Apache 2.0", "The GPL requires sharing source when you distribute changes."),
        Q("Open Source", "Upstream first means...", "Contribute to the project", "Fork and hide it", "Buy a license", "Avoid updates", "Fixes go to the community project first so everyone benefits."),
    };

    public static List<Question> ShuffledDeck(System.Random rng)
    {
        var deck = new List<Question>(All);
        for (int i = deck.Count - 1; i > 0; i--)
        {
            int j = rng.Next(i + 1);
            (deck[i], deck[j]) = (deck[j], deck[i]);
        }
        return deck;
    }

    public static AskedQuestion Ask(Question q, System.Random rng)
    {
        var a = new AskedQuestion { q = q };
        int[] order = { 0, 1, 2, 3 };
        for (int i = 3; i > 0; i--) { int j = rng.Next(i + 1); (order[i], order[j]) = (order[j], order[i]); }
        for (int i = 0; i < 4; i++)
        {
            a.answers[i] = q.answers[order[i]];
            if (order[i] == 0) a.correct = i;
        }
        return a;
    }
}
