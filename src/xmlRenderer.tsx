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

export const renderXMLToReact = (xmlString: string) => {
    const parser = new DOMParser();
    // Wrap it in a wrapper element so we have a single root
    const xmlDoc = parser.parseFromString(`<wrapper>${xmlString}</wrapper>`, "application/xml");
    const root = xmlDoc.documentElement;

    const convertNode = (node: Node, keyPrefix = ""): React.ReactNode => {
        if (node.nodeType === Node.TEXT_NODE) {
            return node.textContent;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as Element;
            const tagName = el.localName || el.tagName;

            const children = [];
            for (let i = 0; i < el.childNodes.length; i++) {
                children.push(convertNode(el.childNodes[i], `${keyPrefix}-${i}`));
            }

            switch (tagName) {
            case 'pre':
                return <pre key={keyPrefix} style={{ backgroundColor: '#f0f0f0', padding: '10px', overflowX: 'auto', marginTop: '10px', marginBottom: '10px' }}>{children}</pre>;
            case 'code':
                return <code key={keyPrefix} style={{ backgroundColor: '#f0f0f0', padding: '2px 4px' }}>{children}</code>;
            case 'br':
                return <br key={keyPrefix} />;
            case 'p':
                return <p key={keyPrefix} style={{ marginBottom: '10px' }}>{children}</p>;
            case 'ul':
                return <ul key={keyPrefix} style={{ listStyleType: 'disc', paddingLeft: '20px' }}>{children}</ul>;
            case 'ol':
                return <ol key={keyPrefix} style={{ listStyleType: 'decimal', paddingLeft: '20px' }}>{children}</ol>;
            case 'li':
                return <li key={keyPrefix}>{children}</li>;
            case 'b':
            case 'strong':
                return <strong key={keyPrefix}>{children}</strong>;
            case 'i':
            case 'em':
                return <em key={keyPrefix}>{children}</em>;
            default:
                return <span key={keyPrefix}>{children}</span>;
            }
        }
        return null;
    };

    return <>{Array.from(root.childNodes).map((child, i) => convertNode(child, `node-${i}`))}</>;
};
