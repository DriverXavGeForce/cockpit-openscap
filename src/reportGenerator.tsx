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
import { Card, CardBody, CardTitle, Alert, Flex, FlexItem, Button, Progress, ProgressMeasureLocation, Title, Icon } from "@patternfly/react-core";
import { Table, Tbody, Tr, Th, Td } from '@patternfly/react-table';
import { CheckCircleIcon, ExclamationCircleIcon } from "@patternfly/react-icons";

const parser = new DOMParser();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function generateHTMLreport(XMLReport: string | null, selectedProfile: string, setSelectedRuleDetails: (details: any) => void, setIsRuleModalOpen: (isOpen: boolean) => void, htmlReportStr = "") {
    if (XMLReport === null) {
        return (
            <Card>
                <CardBody>
                    <Alert variant="danger" isInline title="No benchmark result!!!" ouiaId="DangerAlert" />
                </CardBody>
            </Card>
        );
    } else {
        const doc = parser.parseFromString(XMLReport, "application/xml");
        let targetProfile = doc.getElementsByTagName("Profile")[0];
        for (let p = 0; p < doc.getElementsByTagName("Profile").length; p++) {
            if (doc.getElementsByTagName("Profile")[p].getAttribute("id") === selectedProfile) {
                targetProfile = doc.getElementsByTagName("Profile")[p];
                break;
            }
        }
        return (
            <Card key="viewReport-card">
                <CardTitle size="md">{ targetProfile.getElementsByTagName("title")[0].innerHTML }</CardTitle>
                <CardBody key="viewReport-cardbody">{ targetProfile.getElementsByTagName("description")[0].innerHTML }</CardBody>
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
                                        View HTML report
                                    </Button>
                                </FlexItem>
                                <FlexItem>
                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            const blob = new Blob([htmlReportStr], { type: "text/html" });
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement("a");
                                            a.href = url;
                                            a.download = "report.html";
                                            a.click();
                                            URL.revokeObjectURL(url);
                                        }}
                                    >
                                        Download HTML report
                                    </Button>
                                </FlexItem>
                            </>
                        )}
                    </Flex>
                </CardBody>
                <CardBody>
                    <Flex alignItems={{ default: 'alignItemsCenter' }}>
                        <FlexItem grow={{ default: 'grow' }}>
                            { /* eslint-disable-next-line @typescript-eslint/no-explicit-any */ }
                            <Progress className="scap-score-progress" value={ (doc.getElementsByTagName("TestResult")[0].getElementsByTagName("score")[0].innerHTML) as any } title="Score" measureLocation={ProgressMeasureLocation.inside} />
                        </FlexItem>
                    </Flex>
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
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                const rulesData: any[] = [];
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
                                                            const ruleTitle = doc.getElementsByTagName("Rule")[j].getElementsByTagName("title")[0]?.innerHTML || "";
                                                            const ruleRationale = doc.getElementsByTagName("Rule")[j].getElementsByTagName("rationale")[0]?.innerHTML.replace(/(<([^>]+)>)/gi, '') || "";
                                                            const ruleDescription = doc.getElementsByTagName("Rule")[j].getElementsByTagName("description")[0]?.innerHTML.replace(/(<([^>]+)>)/gi, '') || "";

                                                            const identsElements = doc.getElementsByTagName("Rule")[j].getElementsByTagName("ident");
                                                            const identsList: string[] = [];
                                                            for (let idIdx = 0; idIdx < identsElements.length; idIdx++) {
                                                                identsList.push(identsElements[idIdx].innerHTML);
                                                            }
                                                            const ruleIdents = identsList.join(", ");

                                                            rulesData.push({
                                                                severity,
                                                                element:
    <Tr key={ ruleId as string }>
        <Td>
            <Button
                                                                                variant="link" isInline onClick={() => {
                                                                                    setSelectedRuleDetails({
                                                                                        id: ruleId,
                                                                                        title: ruleTitle,
                                                                                        rationale: ruleRationale,
                                                                                        description: ruleDescription,
                                                                                        severity,
                                                                                        result: ruleResult,
                                                                                        idents: ruleIdents
                                                                                    });
                                                                                    setIsRuleModalOpen(true);
                                                                                }}
            >
                <strong>{ ruleTitle }</strong>
            </Button>
            <br />
            { ruleRationale }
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
    }
}
