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
import { Card, CardBody, CardTitle, Button, TextInput, Checkbox, Title, Flex, FlexItem } from "@patternfly/react-core";
import { Table, Thead, Tbody, Tr, Th, Td } from '@patternfly/react-table';

import cockpit from 'cockpit';
import { ParsedRule } from './types';
import { renderXMLToReact } from './xmlRenderer';
import { SeverityLabel } from './rulesGenerator';

const parser = new DOMParser();
const _ = cockpit.gettext;

const DownloadButtons: React.FC<{ profileId: string, selectedFile: string }> = ({ profileId, selectedFile }) => {
    const [isLoadingTailoring, setIsLoadingTailoring] = React.useState(false);
    const [isLoadingBash, setIsLoadingBash] = React.useState(false);
    const [isLoadingAnsible, setIsLoadingAnsible] = React.useState(false);

    const buildTailoringXml = (pId: string) => {
        const escapeXml = (unsafe: string) =>
            unsafe.replace(/[<>&'"]/g, c => {
                switch (c) {
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '&': return '&amp;';
                case '\'': return '&apos;';
                case '"': return '&quot;';
                default: return c;
                }
            });

        const timestamp = new Date().toISOString();
        let tailoringXml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<xccdf:Tailoring xmlns:xccdf="http://checklists.nist.gov/xccdf/1.2" id="xccdf_scap-tailoring_tailoring_default">\n` +
`  <xccdf:benchmark href="/usr/share/xml/scap/ssg/content/${escapeXml(selectedFile)}" />\n` +
`  <xccdf:version time="${timestamp}">1.0</xccdf:version>\n` +
`  <xccdf:Profile id="xccdf_scap-tailoring_profile_default" extends="${escapeXml(pId)}">\n` +
`    <xccdf:title>Tailored Profile for ${escapeXml(pId)}</xccdf:title>\n` +
`    <xccdf:description>Locally tailored profile</xccdf:description>\n`;

        const checkboxes = document.querySelectorAll('input[id^="checkbox-"]');
        checkboxes.forEach(cb => {
            const ruleId = cb.id.replace('checkbox-', '');
            const selected = (cb as HTMLInputElement).checked ? "true" : "false";
            tailoringXml += `    <xccdf:select idref="${escapeXml(ruleId)}" selected="${selected}" />\n`;
        });

        const seenVarIds = new Set<string>();
        const textInputs = document.querySelectorAll('input[id^="text-"]');
        textInputs.forEach(ti => {
            const varId = ti.getAttribute('data-varid');
            if (varId && !seenVarIds.has(varId)) {
                seenVarIds.add(varId);
                tailoringXml += `    <xccdf:set-value idref="${escapeXml(varId)}">${escapeXml((ti as HTMLInputElement).value)}</xccdf:set-value>\n`;
            }
        });

        tailoringXml += `  </xccdf:Profile>\n</xccdf:Tailoring>`;
        return tailoringXml;
    };

    const generateTailoringFile = async (pId: string) => {
        setIsLoadingTailoring(true);
        try {
            const tailoringXml = buildTailoringXml(pId);
            const blob = new Blob([tailoringXml], { type: "application/xml" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.style.display = "none";
            a.href = url;
            a.download = "tailoring.xml";
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 5000);
        } finally {
            setIsLoadingTailoring(false);
        }
    };

    const generateRemediationScript = async (pId: string, fixType: 'bash' | 'ansible') => {
        if (fixType === 'bash') setIsLoadingBash(true);
        else setIsLoadingAnsible(true);

        const tailoringXml = buildTailoringXml(pId);
        const extension = fixType === 'bash' ? 'sh' : 'yml';
        const mimeType = fixType === 'bash' ? 'text/x-shellscript' : 'text/yaml';
        const outputFile = `remediation.${extension}`;

        try {
            await cockpit.file("/var/tmp/tailoring.xml").replace(tailoringXml);
            await cockpit.spawn(["oscap", "xccdf", "generate", "fix", "--profile", "xccdf_scap-tailoring_profile_default", "--tailoring-file", "tailoring.xml", "--fix-type", fixType, "--output", outputFile, `/usr/share/xml/scap/ssg/content/${selectedFile}`], { directory: "/var/tmp/", superuser: "require" });

            let scriptContent = "";
            const proc = cockpit.spawn(["cat", `/var/tmp/${outputFile}`], { superuser: "require" });
            proc.stream(data => { scriptContent += data });
            await proc;

            const blob = new Blob([scriptContent], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.style.display = "none";
            a.href = url;
            a.download = outputFile;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 5000);
        } catch (err: unknown) {
            console.error(`Failed to generate ${fixType} script:`, err);
        } finally {
            await cockpit.spawn(["rm", "-f", "tailoring.xml", outputFile], { directory: "/var/tmp/", superuser: "require" }).catch(() => {});
            if (fixType === 'bash') setIsLoadingBash(false);
            else setIsLoadingAnsible(false);
        }
    };

    return (
        <Flex alignItems={{ default: 'alignItemsCenter' }}>
            <FlexItem>
                <Button variant="secondary" isLoading={isLoadingTailoring} onClick={() => generateTailoringFile(profileId)}>
                    {_("Download tayloring file")}
                </Button>
            </FlexItem>
            <FlexItem>
                <Button variant="secondary" isLoading={isLoadingBash} onClick={() => generateRemediationScript(profileId, 'bash')}>
                    {_("Download bash remediation script")}
                </Button>
            </FlexItem>
            <FlexItem>
                <Button variant="secondary" isLoading={isLoadingAnsible} onClick={() => generateRemediationScript(profileId, 'ansible')}>
                    {_("Download ansible remediation playbook")}
                </Button>
            </FlexItem>
        </Flex>
    );
};

interface RemediationViewProps {
    id: string;
    rulesXML: string;
    selectedFile: string;
}

export const RemediationView: React.FC<RemediationViewProps> = ({ id, rulesXML, selectedFile }) => {
    const doc = parser.parseFromString(rulesXML, "application/xml");
    const getTags = (parent: Element | Document, name: string) => {
        let els = parent.getElementsByTagNameNS("*", name);
        if (els.length === 0) els = parent.getElementsByTagName(name);
        return els;
    };

    const profiles = getTags(doc, "Profile");
    let targetProfile: Element | null = profiles.length > 0 ? profiles[0] : null;
    for (let p = 0; p < profiles.length; p++) {
        if (profiles[p].getAttribute("id") === id) {
            targetProfile = profiles[p];
            break;
        }
    }

    const rulesData: ParsedRule[] = [];
    if (targetProfile) {
        const selects = getTags(targetProfile, "select");
        const allRules = getTags(doc, "Rule");
        const allValues = getTags(doc, "Value");
        const profileSetValues = getTags(targetProfile, "set-value");

        const selectedMap = new Map<string, boolean>();
        for (let k = 0; k < selects.length; k++) {
            const ruleId = selects[k].getAttribute("idref");
            if (ruleId) {
                selectedMap.set(ruleId, selects[k].getAttribute("selected") === "true");
            }
        }

        for (let j = 0; j < allRules.length; j++) {
            const rule = allRules[j];
            const ruleId = rule.getAttribute("id");
            if (ruleId && selectedMap.has(ruleId)) {
                const severity = rule.getAttribute("severity") || "unknown";
                const titleNode = getTags(rule, "title")[0];
                const descriptionNode = getTags(rule, "description")[0];
                const rationaleNode = getTags(rule, "rationale")[0];

                const title = titleNode ? titleNode.innerHTML : "";

                let defaultValue = "";
                let inputVarId = "";

                const exports = getTags(rule, "check-export");
                if (exports.length > 0) {
                    const varId = exports[0].getAttribute("value-id");
                    if (varId) {
                        inputVarId = varId;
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

                const desc = descriptionNode ? renderXMLToReact(descriptionNode.innerHTML) : (rationaleNode ? renderXMLToReact(rationaleNode.innerHTML) : "");

                rulesData.push({
                    id: ruleId,
                    title,
                    description: desc,
                    rationale: null,
                    severity,
                    defaultValue,
                    inputVarId,
                    isSelected: selectedMap.get(ruleId)
                });
            }
        }
    }

    const severityOrder: { [key: string]: number } = { high: 4, medium: 3, low: 2, info: 1, unknown: 0 };
    rulesData.sort((a, b) => (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0));

    return (
        <Card key="viewReport-card">
            {targetProfile && <CardTitle sizes="md">{ getTags(targetProfile, "title")[0]?.innerHTML }</CardTitle>}
            {targetProfile && <CardBody key="viewReport-cardbody-desc">{ getTags(targetProfile, "description")[0]?.innerHTML }</CardBody>}
            <CardBody>
                <DownloadButtons profileId={id} selectedFile={selectedFile} />
            </CardBody>
            <CardBody key="viewReport-cardbody">
                <Table key="viewReport-table">
                    <Thead>
                        <Tr>
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Severity")}</Title>
                            </Th>
                            <Th>
                                <Title headingLevel="h3" size="md">{_("Rule")}</Title>
                            </Th>
                            <Th width={15}>
                                <Title headingLevel="h3" size="md">{_("Value")}</Title>
                            </Th>
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Enable")}</Title>
                            </Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {rulesData.map(rule => (
                            <Tr key={rule.id}>
                                <Td width={10}>
                                    <SeverityLabel severity={rule.severity} />
                                </Td>
                                <Td>
                                    <strong>{ rule.title }</strong> <br />
                                    { rule.description }
                                </Td>
                                <Td width={15}>
                                    { rule.defaultValue && <TextInput id={ `text-${rule.id}` } data-varid={ rule.inputVarId } type="text" aria-label={_("Rule value")} defaultValue={ rule.defaultValue } /> }
                                </Td>
                                <Td width={10}>
                                    <Checkbox id={ `checkbox-${rule.id}` } aria-label={ rule.title || _('Select rule') } defaultChecked={ rule.isSelected } />
                                </Td>
                            </Tr>
                        ))}
                    </Tbody>
                </Table>
            </CardBody>
        </Card>
    );
};
