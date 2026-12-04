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
import { Alert, Button, Card, CardBody, EmptyState, Spinner, Title, Gallery, Flex, FlexItem, Page, PageSidebar, PageSection, FormSelect, FormSelectOption, AboutModal } from "@patternfly/react-core";

import cockpit from 'cockpit';
import { listProfiles, determineFileName } from './utils';
import { ReportView } from './reportGenerator';
import { RemediationView } from './remediationGenerator';
import { RulesView, SeverityLabel, ResultLabel } from './rulesGenerator';
import { RuleDetails } from './types';

const _ = cockpit.gettext;
const emptySidebar = <PageSidebar isSidebarOpen={false} />;

type ViewState =
    | { type: 'none' }
    | { type: 'loading' }
    | { type: 'error', message: string }
    | { type: 'report', xml: string | null, profileId: string, htmlReportStr: string }
    | { type: 'remediation', xml: string, profileId: string, selectedFile: string }
    | { type: 'rules', xml: string, profileId: string };

export const Application = () => {
    const [info, setInfo] = React.useState("");
    const [selectedProfile, setSelectedProfile] = React.useState("default");
    const [selectedFile, setSelectedFile] = React.useState("");
    const [viewState, setViewState] = React.useState<ViewState>({ type: 'none' });
    const [isRuleModalOpen, setIsRuleModalOpen] = React.useState(false);
    const [selectedRuleDetails, setSelectedRuleDetails] = React.useState<RuleDetails | null>(null);

    React.useEffect(() => {
        cockpit.file("/etc/os-release").read()
                .then((osReleaseStr) => {
                    const fileName = determineFileName(osReleaseStr);
                    setSelectedFile(fileName);
                    runInfo(fileName);
                })
                .catch(() => {
                    const fileName = "ssg-sle15-ds.xml";
                    setSelectedFile(fileName);
                    runInfo(fileName);
                });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function runInfo(fileName: string) {
        await cockpit.spawn(["oscap", "info", "--profiles", "/usr/share/xml/scap/ssg/content/" + fileName])
                .then(stdout => setInfo(stdout))
                .catch(() => setInfo(_("There was an error running oscap command.")));
    }

    const checkProfileSelected = (id: string) => {
        if (id === "default") {
            setViewState({ type: 'error', message: _("Please choose a profile") });
            return false;
        }
        return true;
    };

    async function runBenchmark(id: string, fileName: string) {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });
        await cockpit.spawn(["oscap", "xccdf", "eval", "--profile", id, "--results", "report.xml", "--report", "report.html", "/usr/share/xml/scap/ssg/content/" + fileName], { directory: "/var/tmp/", superuser: "require" })
                .catch(() => { /* expected to fail if vulnerabilities are found */ });

        let htmlReportStr = "";
        await cockpit.file("/var/tmp/report.html").read()
                .then((content) => { htmlReportStr = content })
                .catch(() => { /* ignore */ });

        await cockpit.file("/var/tmp/report.xml").read()
                .then((reportContent) => {
                    setViewState({ type: 'report', xml: reportContent, profileId: id, htmlReportStr });
                })
                .catch(() => {
                    setViewState({ type: 'report', xml: null, profileId: id, htmlReportStr: "" });
                });
        await cockpit.spawn(["rm", "-rf", "report.xml", "report.html"], { directory: "/var/tmp/", superuser: "require" })
                .catch(() => { /* ignore */ });
    }

    const profiles = listProfiles(info);

    async function runRemediation(id: string, fileName: string) {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });
        await cockpit.file("/usr/share/xml/scap/ssg/content/" + fileName).read()
                .then((rulesContent) => {
                    setViewState({ type: 'remediation', xml: rulesContent, profileId: id, selectedFile: fileName });
                })
                .catch(() => {
                    setViewState({ type: 'error', message: _("Failed to load rules content") });
                });
    }

    async function runDisplayRules(id: string, fileName: string) {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });
        await cockpit.file("/usr/share/xml/scap/ssg/content/" + fileName).read()
                .then((rulesContent) => {
                    setViewState({ type: 'rules', xml: rulesContent, profileId: id });
                })
                .catch(() => {
                    setViewState({ type: 'error', message: _("Failed to load rules content") });
                });
    }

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
        case 'error':
            return (
                <Card>
                    <CardBody>
                        <Alert variant="danger" isInline title={viewState.message} ouiaId="DangerAlert" />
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
