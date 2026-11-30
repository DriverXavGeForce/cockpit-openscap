function getScapFile(osReleaseStr) {
    let id = "";
    let versionId = "";
    osReleaseStr.split('\n').forEach(line => {
        if (line.startsWith("ID=")) {
            id = line.split("=")[1].replace(/"/g, '');
        }
        if (line.startsWith("VERSION_ID=")) {
            versionId = line.split("=")[1].replace(/"/g, '');
        }
    });

    let fileName = "";
    if (id === "sles") {
        fileName = "ssg-sle" + versionId.split('.')[0] + "-ds.xml";
    } else if (id.includes("opensuse") || id === "suse-microos") {
        fileName = "ssg-opensuse-ds.xml";
    } else if (id.includes("sl-micro") || id.includes("slmicro")) {
        fileName = "ssg-slmicro" + versionId.split('.')[0] + "-ds.xml";
    } else {
        fileName = "ssg-sle15-ds.xml";
    }
    return fileName;
}
console.log(getScapFile('ID="sles"\nVERSION_ID="16.1"'));
console.log(getScapFile('ID="opensuse-leap"\nVERSION_ID="15.5"'));
