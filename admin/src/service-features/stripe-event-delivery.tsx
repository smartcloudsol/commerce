import React, { useState } from "react";
import { Alert, Anchor, Button, Card, Code, CopyButton, Group, Stack, Text, Title } from "@mantine/core";
import { __ } from "@wordpress/i18n";

type Delivery = {
  stripeAccountId: string;
  mode: string;
  awsAccountId: string;
  region: string;
  partnerSource: string;
  eventBusName: string;
  ruleArn?: string;
};

export function StripeEventDelivery({ load, disabled }: { load: () => Promise<Delivery>; disabled: boolean }) {
  const [delivery, setDelivery] = useState<Delivery>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    setDelivery(undefined);
    try {
      setDelivery(await load());
    } catch (error: unknown) {
      setError(error && typeof error === "object" && "status" in error && error.status === 404
        ? __("This Commerce backend version does not provide event delivery details. See its CloudFormation outputs.", "smartcloud-commerce")
        : __("Could not read event delivery details. Check the saved backend and sign in as a Commerce administrator.", "smartcloud-commerce"));
    } finally {
      setLoading(false);
    }
  }

  const resource = (label: string, value: string) => (
    <Stack gap={4}>
      <Text size="sm" fw={600}>{label}</Text>
      <Group gap="xs">
        <Code style={{ overflowWrap: "anywhere" }}>{value}</Code>
        <CopyButton value={value}>
          {({ copied, copy }) => <Button size="compact-xs" variant="light" onClick={copy}>{copied ? __("Copied", "smartcloud-commerce") : __("Copy", "smartcloud-commerce")}</Button>}
        </CopyButton>
      </Group>
    </Stack>
  );

  return (
    <Card withBorder>
      <Stack>
        <Title order={3}>{__("Stripe event delivery", "smartcloud-commerce")}</Title>
        <Text>{__("Commerce receives Stripe events through an Amazon EventBridge partner source. Load the settings reported by this backend to check the Stripe account, AWS target and rule.", "smartcloud-commerce")}</Text>
        <Group>
          <Button variant="light" onClick={() => void refresh()} loading={loading} disabled={disabled}>{__("Load event delivery settings", "smartcloud-commerce")}</Button>
          <Anchor href="https://dashboard.stripe.com/webhooks" target="_blank" rel="noopener noreferrer">{__("Open Stripe Workbench", "smartcloud-commerce")}</Anchor>
        </Group>
        {error && <Alert color="yellow" role="status">{error}</Alert>}
        {delivery && (
          <Stack>
            {resource(__("Stripe account and mode", "smartcloud-commerce"), `${delivery.stripeAccountId} · ${delivery.mode === "live" ? __("Live", "smartcloud-commerce") : __("Sandbox", "smartcloud-commerce")}`)}
            {resource(__("AWS account and region", "smartcloud-commerce"), `${delivery.awsAccountId} · ${delivery.region}`)}
            {resource(__("Stripe partner source", "smartcloud-commerce"), delivery.partnerSource)}
            {resource(__("EventBridge bus", "smartcloud-commerce"), delivery.eventBusName)}
            {delivery.ruleArn && resource(__("Commerce event rule ARN", "smartcloud-commerce"), delivery.ruleArn)}
            <Text size="sm">{__("Confirm that the partner source is Active, the rule is enabled and a Stripe event reaches Commerce.", "smartcloud-commerce")}</Text>
            <Anchor href={`https://${delivery.region}.console.aws.amazon.com/events/home?region=${delivery.region}#/partners`} target="_blank" rel="noopener noreferrer">{__("Open EventBridge partner sources", "smartcloud-commerce")}</Anchor>
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
