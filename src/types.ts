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
