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
import { Alert, AlertGroup, AlertActionCloseButton, Button, Card, CardBody, EmptyState, Spinner, Title, Gallery, Flex, FlexItem, Page, PageSidebar, PageSection, FormSelect, FormSelectOption, AboutModal } from "@patternfly/react-core";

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

    const {
        viewState,
        selectedFile,
        profiles,
        alerts,
        removeToast,
        runBenchmark,
        runRemediation,
        runDisplayRules
    } = useOscap();

    const renderMainContent = () => {
        switch (viewState.type) {
        case 'loading':
            return (
                <Card>
                    <CardBody>
                        <EmptyState icon={Spinner}>
                            <Title headingLevel="h2">{_("Please wait...")}</Title>
                        </EmptyState>
                    </CardBody>
                </Card>
            );
        case 'report':
            return <ReportView xmlReport={viewState.xml} selectedProfile={viewState.profileId} htmlReportStr={viewState.htmlReportStr} setSelectedRuleDetails={setSelectedRuleDetails} setIsRuleModalOpen={setIsRuleModalOpen} />;
        case 'remediation':
            return <RemediationView rulesXML={viewState.xml} id={viewState.profileId} selectedFile={viewState.selectedFile} />;
        case 'rules':
            return <RulesView rulesXML={viewState.xml} id={viewState.profileId} setSelectedRuleDetails={setSelectedRuleDetails} setIsRuleModalOpen={setIsRuleModalOpen} />;
        default:
            return null;
        }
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
                <Gallery className="ct-cards-grid" hasGutter>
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
                                <FlexItem>
                                    <Button
                                        variant="secondary"
                                        id="remediation-button"
                                        onClick={() => runRemediation(selectedProfile, selectedFile)}
                                    >
                                        {_("Remediation")}
                                    </Button>
                                </FlexItem>
                                <FlexItem>
                                    <Button
                                        variant="secondary"
                                        id="display-rules-button"
                                        onClick={() => runDisplayRules(selectedProfile, selectedFile)}
                                    >
                                        {_("Display rules")}
                                    </Button>
                                </FlexItem>
                            </Flex>
                        </CardBody>
                    </Card>
                    { renderMainContent() }
                </Gallery>
            </PageSection>

            {isRuleModalOpen && selectedRuleDetails && (
                <AboutModal
                    isOpen={isRuleModalOpen}
                    onClose={() => setIsRuleModalOpen(false)}
                    trademark={_("Cockpit OpenSCAP")}
                    productName={_("Rule Details")}
                    brandImageSrc=""
                    brandImageAlt=""
                >
                    <Title headingLevel="h3" size="lg" style={{ marginBottom: '1em' }}>
                        {selectedRuleDetails.title}
                    </Title>
                    <dl>
                        <dt>{_("Rule ID")}</dt>
                        <dd style={{ wordBreak: 'break-all' }}>{selectedRuleDetails.id}</dd>

                        {selectedRuleDetails.idents && (
                            <>
                                <dt>{_("Identifiers (CCE/CVE)")}</dt>
                                <dd style={{ wordBreak: 'break-all' }}>{selectedRuleDetails.idents}</dd>
                            </>
                        )}

                        <dt>{_("Severity")}</dt>
                        <dd><SeverityLabel severity={selectedRuleDetails.severity} /></dd>

                        <dt>{_("Result")}</dt>
                        <dd><ResultLabel result={selectedRuleDetails.result} /></dd>

                        <dt>{_("Rationale")}</dt>
                        <dd>{selectedRuleDetails.rationale}</dd>

                        {selectedRuleDetails.description && (
                            <>
                                <dt>{_("Description")}</dt>
                                <dd>{selectedRuleDetails.description}</dd>
                            </>
                        )}
                    </dl>
                </AboutModal>
            )}
        </Page>
    );
};
