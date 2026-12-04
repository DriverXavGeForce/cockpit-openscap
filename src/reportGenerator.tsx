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
import { Alert, Card, CardTitle, CardBody, Flex, FlexItem, Button, Progress, ProgressMeasureLocation, Title, SearchInput, Toolbar, ToolbarContent, ToolbarItem } from "@patternfly/react-core";
import { Table, Tbody, Tr, Th, Td } from '@patternfly/react-table';
import { ParsedRule, RuleDetails } from './types';
import { renderXMLToReact } from './xmlRenderer';
import { SeverityLabel, ResultLabel } from './rulesGenerator';
import cockpit from 'cockpit';

const parser = new DOMParser();
const _ = cockpit.gettext;

interface ReportViewProps {
    xmlReport: string | null;
    selectedProfile: string;
    htmlReportStr: string;
    setSelectedRuleDetails: (details: RuleDetails) => void;
    setIsRuleModalOpen: (isOpen: boolean) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({ xmlReport, selectedProfile, htmlReportStr, setSelectedRuleDetails, setIsRuleModalOpen }) => {
    const [searchValue, setSearchValue] = React.useState('');

    if (!xmlReport) {
        return (
            <Alert variant="danger" isInline title={_("No benchmark result!!!")} ouiaId="DangerAlert" />
        );
    }

    const doc = parser.parseFromString(xmlReport, "application/xml");
    const profiles = doc.getElementsByTagName("Profile");
    let targetProfile = profiles[0];
    for (let p = 0; p < profiles.length; p++) {
        if (profiles[p].getAttribute("id") === selectedProfile) {
            targetProfile = profiles[p];
            break;
        }
    }

    const scoreString = doc.getElementsByTagName("TestResult")[0]?.getElementsByTagName("score")[0]?.innerHTML || "0";
    const scoreValue = parseFloat(scoreString);

    const rulesData: ParsedRule[] = [];
    const selectedRuleIds = new Set<string>();

    for (let k = 0; k < targetProfile.getElementsByTagName("select").length; k++) {
        const selectNode = targetProfile.getElementsByTagName("select")[k];
        if (selectNode.getAttribute("selected") === "true") {
            const idref = selectNode.getAttribute("idref");
            if (idref) selectedRuleIds.add(idref);
        }
    }

    const testResults = doc.getElementsByTagName("TestResult")[0]?.getElementsByTagName("rule-result") || [];
    const ruleResultsMap = new Map<string, { result: string, severity: string }>();

    for (let i = 0; i < testResults.length; i++) {
        const ruleId = testResults[i].getAttribute("idref");
        if (ruleId && selectedRuleIds.has(ruleId)) {
            const resultNode = testResults[i].getElementsByTagName("result")[0];
            const ruleResult = resultNode ? resultNode.innerHTML : "unknown";
            if (ruleResult !== "notselected") {
                const severity = testResults[i].getAttribute("severity") || "unknown";
                ruleResultsMap.set(ruleId, { result: ruleResult, severity });
            }
        }
    }

    const rules = doc.getElementsByTagName("Rule");
    for (let j = 0; j < rules.length; j++) {
        const ruleId = rules[j].getAttribute("id");
        if (ruleId && ruleResultsMap.has(ruleId)) {
            const { result, severity } = ruleResultsMap.get(ruleId)!;
            const titleNode = rules[j].getElementsByTagName("title")[0];
            const rationaleNode = rules[j].getElementsByTagName("rationale")[0];
            const descNode = rules[j].getElementsByTagName("description")[0];

            const ruleTitle = titleNode?.innerHTML || "";
            const ruleRationale = rationaleNode ? renderXMLToReact(rationaleNode.innerHTML) : "";
            const ruleDescription = descNode ? renderXMLToReact(descNode.innerHTML) : "";

            const identsElements = rules[j].getElementsByTagName("ident");
            const identsList: string[] = [];
            for (let idIdx = 0; idIdx < identsElements.length; idIdx++) {
                identsList.push(identsElements[idIdx].innerHTML);
            }
            const ruleIdents = identsList.join(", ");

            rulesData.push({
                id: ruleId,
                title: ruleTitle,
                rationale: ruleRationale,
                description: ruleDescription,
                severity,
                result,
                idents: ruleIdents
            });
        }
    }

    const severityOrder: { [key: string]: number } = { high: 4, medium: 3, low: 2, info: 1, unknown: 0 };
    const filteredRules = rulesData.filter(rule => {
        if (!searchValue) return true;
        const lowerSearch = searchValue.toLowerCase();
        return (
            rule.title.toLowerCase().includes(lowerSearch) ||
            rule.id.toLowerCase().includes(lowerSearch) ||
            (rule.idents && rule.idents.toLowerCase().includes(lowerSearch))
        );
    });
    filteredRules.sort((a, b) => (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0));

    return (
        <Card isPlain>
            <CardTitle sizes="md">{ targetProfile.getElementsByTagName("title")[0]?.innerHTML }</CardTitle>
            <CardBody>{ targetProfile.getElementsByTagName("description")[0]?.innerHTML }</CardBody>

            <CardBody>
                <Flex alignItems={{ default: 'alignItemsCenter' }}>
                    {htmlReportStr && (
                        <>
                            <FlexItem>
                                <Button
                                    variant="secondary"
                                    component="a"
                                    href={URL.createObjectURL(new Blob([htmlReportStr], { type: "text/html;charset=utf-8" }))}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {_("View HTML report")}
                                </Button>
                            </FlexItem>
                            <FlexItem>
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        const blob = new Blob([htmlReportStr], { type: "text/html" });
                                        const url = URL.createObjectURL(blob);
                                        const a = document.createElement("a");
                                        a.style.display = "none";
                                        a.href = url;
                                        a.download = "report.html";
                                        document.body.appendChild(a);
                                        a.click();
                                        setTimeout(() => {
                                            document.body.removeChild(a);
                                            URL.revokeObjectURL(url);
                                        }, 5000);
                                    }}
                                >
                                    {_("Download HTML report")}
                                </Button>
                            </FlexItem>
                        </>
                    )}
                </Flex>
            </CardBody>

            <CardBody>
                <Flex alignItems={{ default: 'alignItemsCenter' }}>
                    <FlexItem grow={{ default: 'grow' }}>
                        <Progress className="scap-score-progress" value={ isNaN(scoreValue) ? 0 : scoreValue } title={<strong>{_("Score")}</strong>} measureLocation={ProgressMeasureLocation.inside} />
                    </FlexItem>
                </Flex>
            </CardBody>

            <CardBody>
                <Toolbar>
                    <ToolbarContent>
                        <ToolbarItem>
                            <SearchInput
                                placeholder={_("Find by name, id or identifiers...")}
                                value={searchValue}
                                onChange={(_event, value) => setSearchValue(value)}
                                onClear={() => setSearchValue('')}
                            />
                        </ToolbarItem>
                    </ToolbarContent>
                </Toolbar>
                <Table>
                    <Tbody key="viewReport-body">
                        <Tr key="viewReport-title">
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Severity")}</Title>
                            </Th>
                            <Th>
                                <Title headingLevel="h3" size="md">{_("Rule")}</Title>
                            </Th>
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Status")}</Title>
                            </Th>
                        </Tr>
                        {filteredRules.map(rule => (
                            <Tr key={rule.id}>
                                <Td> <SeverityLabel severity={rule.severity} /> </Td>
                                <Td>
                                    <Button
                                        variant="link" isInline onClick={() => {
                                            setSelectedRuleDetails({
                                                id: rule.id,
                                                title: rule.title,
                                                rationale: rule.rationale,
                                                description: rule.description,
                                                severity: rule.severity,
                                                result: rule.result || "",
                                                idents: rule.idents || ""
                                            });
                                            setIsRuleModalOpen(true);
                                        }}
                                    >
                                        <strong>{ rule.title }</strong>
                                    </Button>
                                    <br />
                                    { rule.rationale }
                                </Td>
                                <Td>
                                    <ResultLabel result={rule.result || "unknown"} />
                                </Td>
                            </Tr>
                        ))}
                    </Tbody>
                </Table>
            </CardBody>
        </Card>
    );
};
