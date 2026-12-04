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
import { Card, CardTitle, CardBody, Title, Button, Label, SearchInput, Toolbar, ToolbarContent, ToolbarItem } from "@patternfly/react-core";
import { Table, Thead, Tbody, Tr, Th, Td } from '@patternfly/react-table';
import { ExclamationCircleIcon, ExclamationTriangleIcon, InfoCircleIcon, QuestionCircleIcon, CheckCircleIcon, MinusCircleIcon } from "@patternfly/react-icons";
import cockpit from 'cockpit';

import { ParsedRule, RuleDetails } from './types';
import { renderXMLToReact } from './xmlRenderer';

const parser = new DOMParser();
const _ = cockpit.gettext;

export const SeverityLabel = ({ severity }: { severity: string }) => {
    switch (severity.toLowerCase()) {
    case 'high':
        return <Label color="red" icon={<ExclamationCircleIcon />}>{_("High")}</Label>;
    case 'medium':
        return <Label color="orange" icon={<ExclamationTriangleIcon />}>{_("Medium")}</Label>;
    case 'low':
        return <Label color="blue" icon={<InfoCircleIcon />}>{_("Low")}</Label>;
    case 'info':
        return <Label color="blue" icon={<InfoCircleIcon />}>{_("Info")}</Label>;
    default:
        return <Label color="grey" icon={<QuestionCircleIcon />}>{severity}</Label>;
    }
};

export const ResultLabel = ({ result }: { result: string }) => {
    const res = result.toLowerCase();
    switch (res) {
    case 'pass':
    case 'fixed':
        return <Label color="green" icon={<CheckCircleIcon />}>{result}</Label>;
    case 'fail':
        return <Label color="red" icon={<ExclamationCircleIcon />}>{result}</Label>;
    case 'error':
        return <Label color="red" icon={<ExclamationTriangleIcon />}>{result}</Label>;
    case 'notapplicable':
    case 'notchecked':
    case 'notselected':
        return <Label color="grey" icon={<MinusCircleIcon />}>{result}</Label>;
    default:
        if (res.includes('n/a')) {
            return <Label color="grey">{result}</Label>;
        }
        return <Label color="grey" icon={<QuestionCircleIcon />}>{result}</Label>;
    }
};

interface RulesViewProps {
    id: string;
    rulesXML: string;
    setSelectedRuleDetails: (details: RuleDetails) => void;
    setIsRuleModalOpen: (isOpen: boolean) => void;
}

export const RulesView: React.FC<RulesViewProps> = ({ id, rulesXML, setSelectedRuleDetails, setIsRuleModalOpen }) => {
    const [searchValue, setSearchValue] = React.useState('');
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

        const selectedRuleIds = new Set<string>();
        for (let k = 0; k < selects.length; k++) {
            if (selects[k].getAttribute("selected") === "true") {
                const ruleId = selects[k].getAttribute("idref");
                if (ruleId) selectedRuleIds.add(ruleId);
            }
        }

        for (let j = 0; j < allRules.length; j++) {
            const ruleId = allRules[j].getAttribute("id");
            if (ruleId && selectedRuleIds.has(ruleId)) {
                const rule = allRules[j];
                const severity = rule.getAttribute("severity") || "unknown";
                const titleNode = getTags(rule, "title")[0];
                const descriptionNode = getTags(rule, "description")[0];
                const rationaleNode = getTags(rule, "rationale")[0];
                const identNodes = getTags(rule, "ident");

                const title = titleNode ? titleNode.innerHTML : "";
                const ruleDescription = descriptionNode ? renderXMLToReact(descriptionNode.innerHTML) : "";
                const ruleRationale = rationaleNode ? renderXMLToReact(rationaleNode.innerHTML) : "";

                const identsList: string[] = [];
                for (let i = 0; i < identNodes.length; i++) {
                    identsList.push(identNodes[i].innerHTML);
                }
                const idents = identsList.join(", ");

                rulesData.push({
                    id: ruleId,
                    title,
                    description: ruleDescription,
                    rationale: ruleRationale,
                    severity,
                    idents
                });
            }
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
            {targetProfile && <CardTitle sizes="md">{ getTags(targetProfile, "title")[0]?.innerHTML }</CardTitle>}
            {targetProfile && <CardBody>{ getTags(targetProfile, "description")[0]?.innerHTML }</CardBody>}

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
                    <Thead>
                        <Tr>
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Severity")}</Title>
                            </Th>
                            <Th width={10}>
                                <Title headingLevel="h3" size="md">{_("Identifiers")}</Title>
                            </Th>
                            <Th>
                                <Title headingLevel="h3" size="md">{_("Rule")}</Title>
                            </Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {filteredRules.map(rule => (
                            <Tr key={rule.id}>
                                <Td width={10}>
                                    <SeverityLabel severity={rule.severity} />
                                </Td>
                                <Td width={10}>
                                    { rule.idents }
                                </Td>
                                <Td>
                                    <Button
                                        variant="link" isInline onClick={() => {
                                            setSelectedRuleDetails({
                                                id: rule.id,
                                                title: rule.title,
                                                rationale: rule.rationale,
                                                description: rule.description,
                                                severity: rule.severity,
                                                result: _("N/A (Rules Display)"),
                                                idents: rule.idents || ""
                                            });
                                            setIsRuleModalOpen(true);
                                        }}
                                    >
                                        <strong>{ rule.title }</strong>
                                    </Button>
                                    <br />
                                    { rule.description || rule.rationale }
                                </Td>
                            </Tr>
                        ))}
                    </Tbody>
                </Table>
            </CardBody>
        </Card>
    );
};
