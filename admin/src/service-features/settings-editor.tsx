import React from "react";
import { Alert, Autocomplete, Button, Card, Group, Select, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import { __ } from "@wordpress/i18n";
import type { Service } from "../service-types";
import { RuntimeRegistration } from "./runtime-registration";
import { StripeEventDelivery } from "./stripe-event-delivery";

type Props = {
  section: string;
  service: Service;
  setService: (value: Service) => void;
  remoteIntro: React.ReactNode;
  remoteLoaded: boolean;
  busy: boolean;
  features: string[];
  apis: string[];
  readiness: string;
  check: () => Promise<void>;
  saveRemote: () => Promise<void>;
  stripeContextKey: string;
  stripeContext: () => string;
  enroll: (code: string) => Promise<unknown>;
  loadEventDelivery: React.ComponentProps<typeof StripeEventDelivery>["load"];
  askRemove: (label: string, action: () => void) => void;
};

export default function SettingsEditor({
  section, service, setService, remoteIntro, remoteLoaded, busy, features, apis,
  readiness, check, saveRemote, stripeContextKey, stripeContext, enroll, loadEventDelivery, askRemove,
}: Props) {
  return (
    <>
      {section === "api-settings" && (
        <>
          {remoteIntro}
          <Card withBorder>
            <Stack>
              <Title order={3}>
                {__(
                  "Commerce API configuration",
                  "smartcloud-commerce",
                )}
              </Title>
              <Select
                label={__("Backend connection", "smartcloud-commerce")}
                value={service.apiConnection}
                disabled={!remoteLoaded || busy}
                data={[
                  {
                    value: "gatey",
                    label: __(
                      "Gatey API (Access Token)",
                      "smartcloud-commerce",
                    ),
                  },
                  {
                    value: "direct",
                    label: __(
                      "Direct URL (Cognito access token)",
                      "smartcloud-commerce",
                    ),
                  },
                ]}
                onChange={(value) =>
                  setService({
                    ...service,
                    apiConnection: value || "direct",
                  })
                }
              />
              <Text size="sm" c="dimmed">
                {__(
                  "Both connection methods send the signed-in user's Cognito access token. Administrator actions also require backend administrator permissions. Only the readiness check (/health) is public.",
                  "smartcloud-commerce",
                )}
              </Text>
              {service.apiConnection === "gatey" ? (
                <Autocomplete
                  label={__("REST API name", "smartcloud-commerce")}
                  description={__(
                    "Choose an API configured with Access Token authorization in Gatey, or enter its exact name.",
                    "smartcloud-commerce",
                  )}
                  data={apis}
                  value={service.apiName}
                  disabled={!remoteLoaded || busy}
                  onChange={(apiName) =>
                    setService({ ...service, apiName })
                  }
                />
              ) : (
                <TextInput
                  label={__(
                    "Commerce API URL (HTTPS)",
                    "smartcloud-commerce",
                  )}
                  value={service.apiUrl}
                  disabled={!remoteLoaded || busy}
                  onChange={(e) =>
                    setService({
                      ...service,
                      apiUrl: e.currentTarget.value,
                    })
                  }
                />
              )}
              <Group justify="space-between">
                <Button
                  variant="light"
                  disabled={!remoteLoaded || busy}
                  onClick={check}
                >
                  {__("Check backend readiness", "smartcloud-commerce")}
                </Button>
                <Button
                  disabled={!remoteLoaded}
                  loading={busy}
                  onClick={saveRemote}
                >
                  {__("Save API settings", "smartcloud-commerce")}
                </Button>
              </Group>
              {readiness && <Text role="status">{readiness}</Text>}
              <RuntimeRegistration
                key={stripeContextKey}
                contextKey={stripeContextKey}
                getContext={stripeContext}
                disabled={!remoteLoaded || busy}
                enroll={(code) => enroll(code)}
              />
            </Stack>
          </Card>
          <StripeEventDelivery key={stripeContextKey} disabled={!remoteLoaded || busy} load={loadEventDelivery} />
        </>
      )}
      {section === "feature-mappings" && (
        <>
          {remoteIntro}
          <Text>
            {__(
              "Enter the Stripe Product Feature lookup key and its Cognito group. Use the lookup key from Stripe, not the feat_ object ID.",
              "smartcloud-commerce",
            )}
          </Text>
          {service.mappings.map((row, index) => (
            <Card key={index} withBorder>
              <Stack>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  <Autocomplete
                    data={features}
                    label={__(
                      "Stripe Product Feature",
                      "smartcloud-commerce",
                    )}
                    value={row.feature}
                    disabled={!remoteLoaded || busy}
                    onChange={(feature) => {
                      setService({
                        ...service,
                        mappings: service.mappings.map((r, i) =>
                          i === index ? { ...r, feature } : r,
                        ),
                      });
                    }}
                  />
                  <TextInput
                    label={__("Cognito group", "smartcloud-commerce")}
                    description={__(
                      "Use a managed group name beginning with commerce-.",
                      "smartcloud-commerce",
                    )}
                    value={row.group}
                    disabled={!remoteLoaded || busy}
                    onChange={(e) => {
                      const group = e.currentTarget.value;
                      setService({
                        ...service,
                        mappings: service.mappings.map((r, i) =>
                          i === index ? { ...r, group } : r,
                        ),
                      });
                    }}
                  />
                </SimpleGrid>
                <Group justify="end">
                  <Button
                    variant="subtle"
                    color="red"
                    disabled={!remoteLoaded || busy}
                    onClick={() =>
                      askRemove(`${row.feature} → ${row.group}`, () =>
                        setService({
                          ...service,
                          mappings: service.mappings.filter(
                            (_, i) => i !== index,
                          ),
                        }),
                      )
                    }
                  >
                    {__("Remove mapping", "smartcloud-commerce")}
                  </Button>
                </Group>
              </Stack>
            </Card>
          ))}
          <Button
            variant="light"
            disabled={
              !remoteLoaded || busy || service.mappings.length >= 100
            }
            onClick={() =>
              setService({
                ...service,
                mappings: [
                  ...service.mappings,
                  { feature: "", group: "" },
                ],
              })
            }
          >
            {__("Add feature mapping", "smartcloud-commerce")}
          </Button>
          <Alert>
            {__(
              "Saving mappings does not apply the access policy. The Commerce backend must reconcile groups and enforce access to CloudFront paths and knowledge-base documents.",
              "smartcloud-commerce",
            )}
          </Alert>
          <Group justify="end">
            <Button
              disabled={!remoteLoaded}
              loading={busy}
              onClick={saveRemote}
            >
              {__("Save feature mappings", "smartcloud-commerce")}
            </Button>
          </Group>
        </>
      )}
    </>
  );
}
