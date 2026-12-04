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

export interface RuleDetails {
    id: string;
    title: string;
    rationale: React.ReactNode;
    description: React.ReactNode;
    severity: string;
    result: string;
    idents: string;
}

export interface ParsedRule {
    id: string;
    title: string;
    rationale: React.ReactNode;
    description: React.ReactNode;
    severity: string;
    result?: string;
    idents?: string;
    defaultValue?: string;
    inputVarId?: string;
    isSelected?: boolean;
}

export interface ProfileData {
    id: string;
    title: string;
    description: string;
}

export interface ToastAlert {
    key: number;
    variant: 'success' | 'danger' | 'warning' | 'info';
    title: string;
    message?: string;
}

export type ViewState =
    | { type: 'none' }
    | { type: 'loading' }
    | { type: 'error', message: string }
    | { type: 'report', xml: string | null, profileId: string, htmlReportStr: string }
    | { type: 'remediation', xml: string, profileId: string, selectedFile: string }
    | { type: 'rules', xml: string, profileId: string };
