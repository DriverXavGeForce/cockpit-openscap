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
import cockpit from 'cockpit';
import { determineFileName, listProfiles } from './utils';
import { ViewState, ToastAlert } from './types';

const _ = cockpit.gettext;

export function useOscap() {
    const [info, setInfo] = React.useState("");
    const [selectedFile, setSelectedFile] = React.useState("");
    const [viewState, setViewState] = React.useState<ViewState>({ type: 'none' });
    const [alerts, setAlerts] = React.useState<ToastAlert[]>([]);

    const addToast = React.useCallback((variant: ToastAlert['variant'], title: string, message?: string) => {
        setAlerts(prev => [...prev, { key: Date.now(), variant, title, message }]);
    }, []);

    const removeToast = React.useCallback((key: number) => {
        setAlerts(prev => prev.filter(alert => alert.key !== key));
    }, []);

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
                .catch(() => addToast('danger', _("There was an error running oscap command.")));
    }

    const profiles = React.useMemo(() => listProfiles(info), [info]);

    const checkProfileSelected = (id: string) => {
        if (id === "default") {
            addToast('warning', _("Please choose a profile"));
            return false;
        }
        return true;
    };

    const runBenchmark = async (id: string, fileName: string) => {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });

        await cockpit.spawn(["oscap", "xccdf", "eval", "--profile", id, "--results", "report.xml", "--report", "report.html", "/usr/share/xml/scap/ssg/content/" + fileName], { directory: "/var/tmp/", superuser: "require" })
                .catch(() => { /* expected to fail if vulnerabilities are found, we don't toast here */ });

        let htmlReportStr = "";
        await cockpit.file("/var/tmp/report.html").read()
                .then((content) => { htmlReportStr = content })
                .catch(() => { addToast('warning', _("Could not read HTML report file.")) });

        await cockpit.file("/var/tmp/report.xml").read()
                .then((reportContent) => {
                    setViewState({ type: 'report', xml: reportContent, profileId: id, htmlReportStr });
                })
                .catch(() => {
                    addToast('danger', _("Failed to load XML report content."));
                    setViewState({ type: 'none' });
                });

        await cockpit.spawn(["rm", "-rf", "report.xml", "report.html"], { directory: "/var/tmp/", superuser: "require" })
                .catch((e) => { addToast('warning', _("Failed to clean up temporary files."), String(e)) });
    };

    const runRemediation = async (id: string, fileName: string) => {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });

        await cockpit.file("/usr/share/xml/scap/ssg/content/" + fileName).read()
                .then((rulesContent) => {
                    setViewState({ type: 'remediation', xml: rulesContent, profileId: id, selectedFile: fileName });
                })
                .catch(() => {
                    addToast('danger', _("Failed to load rules content"));
                    setViewState({ type: 'none' });
                });
    };

    const runDisplayRules = async (id: string, fileName: string) => {
        if (!checkProfileSelected(id)) return;
        setViewState({ type: 'loading' });

        await cockpit.file("/usr/share/xml/scap/ssg/content/" + fileName).read()
                .then((rulesContent) => {
                    setViewState({ type: 'rules', xml: rulesContent, profileId: id });
                })
                .catch(() => {
                    addToast('danger', _("Failed to load rules content"));
                    setViewState({ type: 'none' });
                });
    };

    return {
        viewState,
        selectedFile,
        profiles,
        alerts,
        addToast,
        removeToast,
        runBenchmark,
        runRemediation,
        runDisplayRules
    };
}
