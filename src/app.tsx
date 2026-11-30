/*
 * Copyright (C) 2025 SUSE LLC
 *
 * This program is free software; you can redistribute it and/or modify it
 * under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation; either version 2.1 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful, but
 * WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
 * Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with Cockpit; If not, see <http://www.gnu.org/licenses/>.
 *
 * To contact SUSE LLC about this file by physical or electronic mail, you may
 * find current contact information at www.suse.com.
 */

import React from 'react';
import { Table, Thead, Tbody, Tr, Th, Td } from '@patternfly/react-table';
import { Alert, Button, Card, CardBody, CardTitle, EmptyState, Spinner, Title, Gallery, Page, PageSidebar, PageSection, Progress, ProgressMeasureLocation, FormSelect, FormSelectOption, Icon, Checkbox, TextInput } from "@patternfly/react-core";
import { CheckCircleIcon, ExclamationCircleIcon } from "@patternfly/react-icons";

import cockpit from 'cockpit';

const _ = cockpit.gettext;
const emptySidebar = <PageSidebar isSidebarOpen={false} />;

const parser = new DOMParser();

export const Application = () => {
    const [info, setInfo] = React.useState("");
    const [selectedProfile, setSelectedProfile] = React.useState("--Please choose a profile--");
    const [selectedFile, setSelectedFile] = React.useState("--Please choose a file--");
    const [reportHTML, setReportHTML] = React.useState("");

    React.useEffect(() => {
        cockpit.file("/etc/os-release").read()
                .then((osReleaseStr) => {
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

                    setSelectedFile(fileName);
                    run_info(fileName);
                })
                .catch(() => {
                    const fileName = "ssg-sle15-ds.xml";
                    setSelectedFile(fileName);
                    run_info(fileName);
                });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function listProfiles(result) {
        return result.split('\n')
                .filter(line => !line.includes('WARNING') && line.trim() !== '')
                .map(line => line.trim().split(':'));
    }

    async function run_info(file_name) {
        await cockpit.spawn(["oscap", "info", "--profiles", "/usr/share/xml/scap/ssg/content/" + file_name])
                .then(stdout => setInfo(stdout))
                .catch(() => setInfo("There was an error running oscap command."));
    }

    async function run_benchmark(id, file_name) {
        setReportHTML(loadingSpinner());
        await cockpit.spawn(["oscap", "xccdf", "eval", "--profile", id, "--results", "report.xml", "/usr/share/xml/scap/ssg/content/" + file_name], { directory: "/var/tmp/", superuser: "require" })
                .catch(() => { /* expected to fail if vulnerabilities are found */ });
        await cockpit.file("/var/tmp/report.xml").read()
                .then((reportContent) => {
                    setReportHTML(generateHTMLreport(reportContent));
                })
                .catch(() => {
                    setReportHTML(generateHTMLreport(null));
                });
        await cockpit.spawn(["rm", "-rf", "report.xml"], { directory: "/var/tmp/", superuser: "require" })
                .catch(() => { /* ignore */ });
    }

    const profiles = listProfiles(info);

    const loadingSpinner = () => {
        return (
            <Card>
                <CardBody>
                    <EmptyState icon={Spinner}>
                        <Title headingLevel="h2">{_("Please wait...")}</Title>
                    </EmptyState>
                </CardBody>
            </Card>
        );
    };

    function generateHTMLreport(XMLReport) {
        if (XMLReport === null) {
            const viewReport = (
                <Card>
                    <CardBody>
                        <Alert variant="danger" isInline title="No benchmark result!!!" ouiaId="DangerAlert" />
                    </CardBody>
                </Card>
            );
            return viewReport;
        } else {
            const doc = parser.parseFromString(XMLReport, "application/xml");
            let targetProfile = doc.getElementsByTagName("Profile")[0];
            for (let p = 0; p < doc.getElementsByTagName("Profile").length; p++) {
                if (doc.getElementsByTagName("Profile")[p].getAttribute("id") === selectedProfile) {
                    targetProfile = doc.getElementsByTagName("Profile")[p];
                    break;
                }
            }
            const viewReport = (
                <Card key="viewReport-card">
                    <CardTitle size="md">{ targetProfile.getElementsByTagName("title")[0].innerHTML }</CardTitle>
                    <CardBody key="viewReport-cardbody">{ targetProfile.getElementsByTagName("description")[0].innerHTML }</CardBody>
                    <CardBody>
                        <Progress className="scap-score-progress" value={ doc.getElementsByTagName("TestResult")[0].getElementsByTagName("score")[0].innerHTML } title="Score" measureLocation={ProgressMeasureLocation.inside} />
                    </CardBody>
                    <CardBody>
                        <Table>
                            <Tbody key="viewReport-body">
                                <Tr key="viewReport-title">
                                    <Th>
                                        <Title headingLevel="h3" size="md">Rule</Title>
                                    </Th>
                                    <Th width={10}>
                                        <Title headingLevel="h3" size="md">Severity</Title>
                                    </Th>
                                    <Th width={10}>
                                        <Title headingLevel="h3" size="md">Status</Title>
                                    </Th>
                                </Tr>
                                { (function() {
                                    const rulesData = [];
                                    for (let k = 0; k < targetProfile.getElementsByTagName("select").length; k++) {
                                        if (targetProfile.getElementsByTagName("select")[k].getAttribute("selected") === "true") {
                                            for (let i = 0; i < doc.getElementsByTagName("TestResult")[0].getElementsByTagName("rule-result").length; i++) {
                                                const ruleId = doc.getElementsByTagName("TestResult")[0].getElementsByTagName("rule-result")[i].attributes[0].nodeValue;
                                                if (ruleId === targetProfile.getElementsByTagName("select")[k].getAttribute("idref")) {
                                                    const ruleResult = doc.getElementsByTagName("TestResult")[0].getElementsByTagName("rule-result")[i].getElementsByTagName("result")[0].innerHTML;
                                                    if (ruleResult !== "notselected") {
                                                        for (let j = 0; j < doc.getElementsByTagName("Rule").length; j++) {
                                                            if (doc.getElementsByTagName("Rule")[j].getAttribute("id") === ruleId) {
                                                                const severity = doc.getElementsByTagName("TestResult")[0].getElementsByTagName("rule-result")[i].getAttribute("severity") || "unknown";
                                                                rulesData.push({
                                                                    severity,
                                                                    element:
    <Tr key={ ruleId }>
        <Td> <strong>{ doc.getElementsByTagName("Rule")[j].getElementsByTagName("title")[0].innerHTML }</strong> <br />
            { doc.getElementsByTagName("Rule")[j].getElementsByTagName("rationale")[0].innerHTML.replace(/(<([^>]+)>)/gi, '') }
        </Td>
        <Td> { severity } </Td>
        <Td>
            { ruleResult === "pass" && <Icon status="success" style={{ marginRight: '8px' }}><CheckCircleIcon /></Icon> }
            { ruleResult === "fail" && <Icon status="danger" style={{ marginRight: '8px' }}><ExclamationCircleIcon /></Icon> }
            { ruleResult }
        </Td>
    </Tr>
                                                                });
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    const severityOrder: { [key: string]: number } = { high: 4, medium: 3, low: 2, info: 1, unknown: 0 };
                                    rulesData.sort((a, b) => (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0));
                                    return rulesData.map(item => item.element);
                                }())}
                            </Tbody>
                        </Table>
                    </CardBody>
                </Card>
            );
            return viewReport;
        }
    }

    async function run_remediation(id, file_name) {
        setReportHTML(loadingSpinner());
        await cockpit.file("/usr/share/xml/scap/ssg/content/" + file_name).read()
                .then((rulesContent) => {
                    setReportHTML(generate_remediation(id, rulesContent));
                })
                .catch(() => {
                    setReportHTML(
                        <Card>
                            <CardBody>
                                <Alert variant="danger" isInline title="Failed to load rules content" ouiaId="DangerAlert" />
                            </CardBody>
                        </Card>
                    );
                });
    }

    function generate_remediation(id, rulesXML) {
        const doc = parser.parseFromString(rulesXML, "application/xml");
        const getTags = (parent, name) => {
            let els = parent.getElementsByTagNameNS("*", name);
            if (els.length === 0) els = parent.getElementsByTagName(name);
            return els;
        };

        const profiles = getTags(doc, "Profile");
        let targetProfile = profiles.length > 0 ? profiles[0] : null;
        for (let p = 0; p < profiles.length; p++) {
            if (profiles[p].getAttribute("id") === id) {
                targetProfile = profiles[p];
                break;
            }
        }

        const rulesData = [];
        if (targetProfile) {
            const selects = getTags(targetProfile, "select");
            const allRules = getTags(doc, "Rule");
            const allValues = getTags(doc, "Value");
            const profileSetValues = getTags(targetProfile, "set-value");

            for (let k = 0; k < selects.length; k++) {
                const isSelected = selects[k].getAttribute("selected") === "true";
                const ruleId = selects[k].getAttribute("idref");
                if (ruleId) {
                    for (let j = 0; j < allRules.length; j++) {
                        const rule = allRules[j];
                        if (rule.getAttribute("id") === ruleId) {
                            const severity = rule.getAttribute("severity") || "unknown";
                            const titleNode = getTags(rule, "title")[0];
                            const descriptionNode = getTags(rule, "description")[0];
                            const rationaleNode = getTags(rule, "rationale")[0];

                            const title = titleNode ? titleNode.innerHTML : "";
                            let desc = "";
                            let defaultValue = "";

                            const exports = getTags(rule, "check-export");
                            if (exports.length > 0) {
                                const varId = exports[0].getAttribute("value-id");
                                if (varId) {
                                    let overridden = false;
                                    for (let v = 0; v < profileSetValues.length; v++) {
                                        if (profileSetValues[v].getAttribute("idref") === varId) {
                                            defaultValue = profileSetValues[v].innerHTML;
                                            overridden = true;
                                            break;
                                        }
                                    }
                                    if (!overridden) {
                                        for (let v = 0; v < allValues.length; v++) {
                                            if (allValues[v].getAttribute("id") === varId) {
                                                const valNodes = getTags(allValues[v], "value");
                                                for (let vn = 0; vn < valNodes.length; vn++) {
                                                    if (!valNodes[vn].getAttribute("selector")) {
                                                        defaultValue = valNodes[vn].innerHTML;
                                                        break;
                                                    }
                                                }
                                                if (!defaultValue && valNodes.length > 0) {
                                                    defaultValue = valNodes[0].innerHTML;
                                                }
                                                break;
                                            }
                                        }
                                    }
                                }
                            }

                            if (descriptionNode) {
                                desc = descriptionNode.innerHTML.replace(/(<([^>]+)>)/gi, '');
                            } else if (rationaleNode) {
                                desc = rationaleNode.innerHTML.replace(/(<([^>]+)>)/gi, '');
                            }

                            rulesData.push({
                                severity,
                                element:
    <Tr key={ ruleId }>
        <Td>
            <strong>{ title }</strong> <br />
            { desc }
        </Td>
        <Td width={10}>
            { severity }
        </Td>
        <Td width={15}>
            { defaultValue && <TextInput id={ `text-${ruleId}` } type="text" aria-label="Rule value" defaultValue={ defaultValue } /> }
        </Td>
        <Td width={10}>
            <Checkbox id={ `checkbox-${ruleId}` } aria-label={ title || 'Select rule' } defaultChecked={ isSelected } />
        </Td>
    </Tr>
                            });
                            break;
                        }
                    }
                }
            }
        }

        const severityOrder: { [key: string]: number } = { high: 4, medium: 3, low: 2, info: 1, unknown: 0 };
        rulesData.sort((a, b) => (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0));

        const viewSelectRules = (
            <Card key="viewReport-card">
                {targetProfile && <CardTitle size="md">{ getTags(targetProfile, "title")[0]?.innerHTML }</CardTitle>}
                {targetProfile && <CardBody key="viewReport-cardbody-desc">{ getTags(targetProfile, "description")[0]?.innerHTML }</CardBody>}
                <CardBody key="viewReport-cardbody">
                    <Table key="viewReport-table">
                        <Thead>
                            <Tr>
                                <Th>
                                    <Title headingLevel="h3" size="md">Rule</Title>
                                </Th>
                                <Th width={10}>
                                    <Title headingLevel="h3" size="md">Severity</Title>
                                </Th>
                                <Th width={15}>
                                    <Title headingLevel="h3" size="md">Value</Title>
                                </Th>
                                <Th width={10}>
                                    <Title headingLevel="h3" size="md">Enable</Title>
                                </Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            { rulesData.map(item => item.element) }
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
        );
        return viewSelectRules;
    }

    return (
        <Page sidebar={emptySidebar}>
            <PageSection>
                <Gallery className="ct-cards-grid" hasGutter>
                    <Card>
                        <CardBody>
                            <Table>
                                <Tbody key="bench-result-tbody">
                                    <Tr key="profile-select-tr">
                                        <Td key="profile-label-td">
                                            <Title headingLevel="h2" size="md">Select a profile:</Title>
                                        </Td>
                                        <Td key="profile-select-td">
                                            <FormSelect
id="profile"
                                                key="profile-select"
                                                value={ selectedProfile }
                                                onChange={ (_event, value) => setSelectedProfile(value) }
                                                aria-label="Select a profile"
                                            >
                                                <FormSelectOption key="default" value="default" label="--Please choose a profile--" />
                                                {profiles.map(profile => (
                                                    <FormSelectOption key={ profile[0] } value={ profile[0] } label={ profile[1] } />
                                                ))}
                                            </FormSelect>
                                        </Td>
                                        <Td width={10} key="button-run-benchmark-th" className="pf-v6-u-text-align-end">
                                            <Button
variant="primary" id="bench-button"
                                                onClick={() => run_benchmark(selectedProfile, selectedFile)}
                                            >
                                                Run benchmark
                                            </Button>
                                        </Td>
                                        <Td width={10} key="button-run-remediation-td" className="pf-v6-u-text-align-end">
                                            <Button
variant="primary" id="remediation-button"
                                                onClick={() => run_remediation(selectedProfile, selectedFile)}
                                            >
                                                Remediation
                                            </Button>
                                        </Td>
                                    </Tr>
                                </Tbody>
                            </Table>
                        </CardBody>
                    </Card>
                    { reportHTML }
                </Gallery>
            </PageSection>
        </Page>
    );
};
