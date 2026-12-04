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
import { Alert, AlertGroup, AlertActionCloseButton, Button, Card, CardBody, EmptyState, EmptyStateBody, EmptyStateActions, Spinner, Title, Flex, FlexItem, Page, PageSidebar, PageSection, FormSelect, FormSelectOption, Modal, ModalVariant, ModalBody, DescriptionList, DescriptionListGroup, DescriptionListTerm, DescriptionListDescription, Tabs, Tab, TabTitleText } from "@patternfly/react-core";
import { ClipboardCheckIcon } from "@patternfly/react-icons";

import cockpit from 'cockpit';
import { ReportView } from './reportGenerator';
import { RemediationView } from './remediationGenerator';
import { RulesView, SeverityLabel, ResultLabel } from './rulesGenerator';
import { RuleDetails } from './types';
import { useOscap } from './useOscap';

const _ = cockpit.gettext;
const emptySidebar = <PageSidebar isSidebarOpen={false} />;

export const Application = () => {
    const [selectedProfile, setSelectedProfile] = React.useState("default");
    const [isRuleModalOpen, setIsRuleModalOpen] = React.useState(false);
    const [selectedRuleDetails, setSelectedRuleDetails] = React.useState<RuleDetails | null>(null);
    const [activeTabKey, setActiveTabKey] = React.useState<number>(0);

    const {
        benchmarkState,
        rulesXml,
        isLoadingRules,
        selectedFile,
        profiles,
        alerts,
        removeToast,
        runBenchmark,
        loadRules
    } = useOscap();

    const handleTabClick = (event: React.MouseEvent<HTMLElement, MouseEvent> | React.KeyboardEvent | MouseEvent, tabIndex: string | number) => {
        const index = tabIndex as number;
        setActiveTabKey(index);
        if ((index === 1 || index === 2) && !rulesXml && !isLoadingRules) {
            loadRules(selectedFile);
        }
    };

    const renderBenchmarkTab = () => {
        if (benchmarkState.type === 'loading') {
            return (
                <EmptyState icon={Spinner}>
                    <Title headingLevel="h2" size="lg">{_("Running benchmark...")}</Title>
                    <EmptyStateBody>
                        {_("This may take a few minutes depending on the profile size and system speed.")}
                    </EmptyStateBody>
                </EmptyState>
            );
        }
        if (benchmarkState.type === 'report') {
            return (
                <ReportView
                    xmlReport={benchmarkState.xml}
                    selectedProfile={benchmarkState.profileId}
                    htmlReportStr={benchmarkState.htmlReportStr}
                    setSelectedRuleDetails={setSelectedRuleDetails}
                    setIsRuleModalOpen={setIsRuleModalOpen}
                />
            );
        }
        return (
            <EmptyState icon={ClipboardCheckIcon}>
                <Title headingLevel="h2" size="lg">{_("No Benchmark Results")}</Title>
                <EmptyStateBody>
                    {_("Select a security profile from the dropdown above and run a benchmark to view system compliance.")}
                </EmptyStateBody>
                <EmptyStateActions>
                    <Button variant="primary" onClick={() => runBenchmark(selectedProfile, selectedFile)}>
                        {_("Run benchmark")}
                    </Button>
                </EmptyStateActions>
            </EmptyState>
        );
    };

    return (
        <Page sidebar={emptySidebar}>
            <AlertGroup isToast isLiveRegion>
                {alerts.map(({ key, variant, title, message }) => (
                    <Alert
                        key={key}
                        variant={variant}
                        title={title}
                        actionClose={<AlertActionCloseButton title={title} onClose={() => removeToast(key)} />}
                    >
                        {message && <p>{message}</p>}
                    </Alert>
                ))}
            </AlertGroup>

            <PageSection>
                <Card>
                    <CardBody>
                        <Flex alignItems={{ default: 'alignItemsCenter' }}>
                            <FlexItem>
                                <Title headingLevel="h2" size="md">{_("Select a profile:")}</Title>
                            </FlexItem>
                            <FlexItem grow={{ default: 'grow' }}>
                                <FormSelect
                                    id="profile"
                                    key="profile-select"
                                    value={selectedProfile}
                                    onChange={(_event, value) => setSelectedProfile(value)}
                                    aria-label={_("Select a profile")}
                                >
                                    <FormSelectOption key="default" value="default" label={_("--Please choose a profile--")} />
                                    {profiles.map(profile => (
                                        <FormSelectOption key={profile[0]} value={profile[0]} label={profile[1]} />
                                    ))}
                                </FormSelect>
                            </FlexItem>
                            <FlexItem>
                                <Button
                                    variant="primary"
                                    id="bench-button"
                                    onClick={() => runBenchmark(selectedProfile, selectedFile)}
                                >
                                    {_("Run benchmark")}
                                </Button>
                            </FlexItem>
                        </Flex>
                    </CardBody>
                </Card>

                <Tabs activeKey={activeTabKey} onSelect={handleTabClick} className="pf-v6-u-mt-2xl">
                    <Tab eventKey={0} title={<TabTitleText>{_("Benchmark Report")}</TabTitleText>}>
                        <CardBody>
                            { renderBenchmarkTab() }
                        </CardBody>
                    </Tab>
                    <Tab eventKey={1} title={<TabTitleText>{_("Remediation Scripts")}</TabTitleText>}>
                        <CardBody>
                            { isLoadingRules && <EmptyState icon={Spinner}><Title headingLevel="h2" size="lg">{_("Loading rules...")}</Title></EmptyState> }
                            { !isLoadingRules && rulesXml && <RemediationView rulesXML={rulesXml} id={selectedProfile} selectedFile={selectedFile} /> }
                        </CardBody>
                    </Tab>
                    <Tab eventKey={2} title={<TabTitleText>{_("Profile Rules")}</TabTitleText>}>
                        <CardBody>
                            { isLoadingRules && <EmptyState icon={Spinner}><Title headingLevel="h2" size="lg">{_("Loading rules...")}</Title></EmptyState> }
                            { !isLoadingRules && rulesXml && <RulesView rulesXML={rulesXml} id={selectedProfile} setSelectedRuleDetails={setSelectedRuleDetails} setIsRuleModalOpen={setIsRuleModalOpen} /> }
                        </CardBody>
                    </Tab>
                </Tabs>
            </PageSection>

            {isRuleModalOpen && selectedRuleDetails && (
                <Modal
                    variant={ModalVariant.large}
                    title={selectedRuleDetails.title}
                    isOpen={isRuleModalOpen}
                    onClose={() => setIsRuleModalOpen(false)}
                    actions={[
                        <Button key="close" variant="primary" onClick={() => setIsRuleModalOpen(false)}>
                            {_("Close")}
                        </Button>
                    ]}
                >
                    <ModalBody>
                        <DescriptionList isHorizontal isFluid>
                            <DescriptionListGroup>
                                <DescriptionListTerm>{_("Rule ID")}</DescriptionListTerm>
                                <DescriptionListDescription style={{ wordBreak: 'break-all' }}>{selectedRuleDetails.id}</DescriptionListDescription>
                            </DescriptionListGroup>

                            {selectedRuleDetails.idents && (
                                <DescriptionListGroup>
                                    <DescriptionListTerm>{_("Identifiers (CCE/CVE)")}</DescriptionListTerm>
                                    <DescriptionListDescription style={{ wordBreak: 'break-all' }}>{selectedRuleDetails.idents}</DescriptionListDescription>
                                </DescriptionListGroup>
                            )}

                            <DescriptionListGroup>
                                <DescriptionListTerm>{_("Severity")}</DescriptionListTerm>
                                <DescriptionListDescription><SeverityLabel severity={selectedRuleDetails.severity} /></DescriptionListDescription>
                            </DescriptionListGroup>

                            <DescriptionListGroup>
                                <DescriptionListTerm>{_("Result")}</DescriptionListTerm>
                                <DescriptionListDescription><ResultLabel result={selectedRuleDetails.result} /></DescriptionListDescription>
                            </DescriptionListGroup>

                            <DescriptionListGroup>
                                <DescriptionListTerm>{_("Rationale")}</DescriptionListTerm>
                                <DescriptionListDescription>{selectedRuleDetails.rationale}</DescriptionListDescription>
                            </DescriptionListGroup>

                            {selectedRuleDetails.description && (
                                <DescriptionListGroup>
                                    <DescriptionListTerm>{_("Description")}</DescriptionListTerm>
                                    <DescriptionListDescription>{selectedRuleDetails.description}</DescriptionListDescription>
                                </DescriptionListGroup>
                            )}
                        </DescriptionList>
                    </ModalBody>
                </Modal>
            )}
        </Page>
    );
};
