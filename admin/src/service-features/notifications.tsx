import React from "react";
import { Stack, Switch, Text, TextInput } from "@mantine/core";
import { __ } from "@wordpress/i18n";

type Props = {
  draft: any;
  update: (change: (draft: any) => void) => void;
  emailTemplates?: React.ReactNode;
};
export default function Notifications({ draft, update, emailTemplates }: Props) {
  return (
    <Stack mt="md">
      <Text>
        {__(
          "Configure the verified sender and email delivery in your Commerce stack. Enable lifecycle messages and choose their default language here. Templates are edited separately below and saved directly to the backend. Coordinate delivery with Stripe email settings to avoid duplicates.",
          "smartcloud-commerce",
        )}
      </Text>
      <Switch
        label={__("Enable notifications", "smartcloud-commerce")}
        checked={draft.notificationProfile.enabled}
        onChange={(e) =>
          update((d) => {
            d.notificationProfile.enabled = e.currentTarget.checked;
          })
        }
      />
      <TextInput
        label={__("Language", "smartcloud-commerce")}
        value={draft.notificationProfile.locale}
        onChange={(e) =>
          update((d) => {
            d.notificationProfile.locale = e.currentTarget.value;
          })
        }
      />
      <TextInput
        label={__("Sender name", "smartcloud-commerce")}
        value={draft.notificationProfile.senderName}
        onChange={(e) =>
          update((d) => {
            d.notificationProfile.senderName = e.currentTarget.value;
          })
        }
      />
      <TextInput
        label={__("Reply-to email", "smartcloud-commerce")}
        type="email"
        value={draft.notificationProfile.replyTo}
        onChange={(e) =>
          update((d) => {
            d.notificationProfile.replyTo = e.currentTarget.value;
          })
        }
      />
      <Text size="sm" c="dimmed">
        {__(
          "Save and publish the sales draft to apply these delivery preferences. Template content has its own Save email template action.",
          "smartcloud-commerce",
        )}
      </Text>
      {emailTemplates}
    </Stack>
  );
}
