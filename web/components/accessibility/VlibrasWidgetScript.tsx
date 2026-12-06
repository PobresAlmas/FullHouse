"use client";

import { useState } from "react";
import Script from "next/script";

const VLIBRAS_SCRIPT_URL = "https://vlibras.gov.br/app/vlibras-plugin.js";

export function VlibrasWidgetScript() {
    const [loadFailed, setLoadFailed] = useState(false);

    return (
        <>
            <Script
                id="vlibras-widget-loader"
                src={VLIBRAS_SCRIPT_URL}
                strategy="afterInteractive"
                onError={() => setLoadFailed(true)}
            />
            {loadFailed && (
                <span role="status" className="sr-only">
                    O recurso de tradução para Libras está indisponível no momento.
                </span>
            )}
        </>
    );
}
