import React from "react";
import { Alert } from "@mantine/core";
import { __ } from "@wordpress/i18n";

export default function ServiceNote({ section }: Record<string, unknown>) {
  return (
    <Alert>
      {section === "feature-mappings"
        ? __(
            "This Commerce Free build can browse Stripe product features. Mapping those features to Cognito groups requires the Commerce Pro build and a connected Commerce backend.",
            "smartcloud-commerce",
          )
        : section === "api-settings"
          ? __(
              "Commerce backend settings are available in the Commerce Pro build.",
              "smartcloud-commerce",
            )
          : __("These settings are managed through the WP Suite Commerce service.", "smartcloud-commerce")}
    </Alert>
  );
}
