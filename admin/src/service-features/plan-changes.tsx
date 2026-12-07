import React from "react";
import { Button, Card, Group, Select, Stack, Switch, Text } from "@mantine/core";
import { __ } from "@wordpress/i18n";

type Props = {
  families: any[];
  offers: any[];
  setTab: (tab: string) => void;
  update: (change: (draft: any) => void) => void;
  askRemove: (label: string, action: (draft: any) => void) => void;
};
export default function PlanChanges({ families, offers, setTab, update, askRemove }: Props) {
  return (
    <Stack mt="md">
      <Text size="sm">
        {__(
          "Set allowed upgrades, downgrades and cancellation within each subscription type, including timing and proration. Plan changes are a Pro feature and require your own Commerce backend.",
          "smartcloud-commerce",
        )}
      </Text>
      {!families.length ? (
        <Group>
          <Text>
            {__("Add a subscription type first.", "smartcloud-commerce")}
          </Text>
          <Button variant="light" onClick={() => setTab("families")}>
            {__("Go to subscription types", "smartcloud-commerce")}
          </Button>
        </Group>
      ) : (
        !offers.length && (
          <Group>
            <Text>
              {__(
                "Add recurring plans before setting plan changes.",
                "smartcloud-commerce",
              )}
            </Text>
            <Button variant="light" onClick={() => setTab("plans")}>
              {__("Go to plans and prices", "smartcloud-commerce")}
            </Button>
          </Group>
        )
      )}
      {families.map((f: any, fi: number) => {
        const choices = offers
          .filter(
            (o: any) =>
              o.familyId === f.id &&
              o.prices.some((p: any) => p.interval !== null),
          )
          .map((o: any) => ({ value: o.id, label: o.name }));
        return (
          <Card withBorder key={f.id}>
            <Stack>
              <Text fw={600}>{f.name}</Text>
              <Switch
                label={__("Allow cancellation", "smartcloud-commerce")}
                checked={f.cancellation.enabled}
                onChange={(e) =>
                  update((d) => {
                    d.families[fi].cancellation.enabled =
                      e.currentTarget.checked;
                  })
                }
              />
              <Switch
                label={__(
                  "Cancel at the end of the billing period",
                  "smartcloud-commerce",
                )}
                checked={f.cancellation.atPeriodEnd}
                onChange={(e) =>
                  update((d) => {
                    d.families[fi].cancellation.atPeriodEnd =
                      e.currentTarget.checked;
                  })
                }
              />
              {f.transitions.map((rule: any, ri: number) => (
                <Card withBorder key={ri}>
                  <Stack>
                    <Select
                      label={__("From plan", "smartcloud-commerce")}
                      data={choices}
                      value={rule.fromOfferId || null}
                      onChange={(v) =>
                        update((d) => {
                          d.families[fi].transitions[ri].fromOfferId =
                            v || "";
                        })
                      }
                    />
                    <Select
                      label={__("To plan", "smartcloud-commerce")}
                      data={choices}
                      value={rule.toOfferId || null}
                      onChange={(v) =>
                        update((d) => {
                          d.families[fi].transitions[ri].toOfferId =
                            v || "";
                        })
                      }
                    />
                    <Select
                      label={__("When", "smartcloud-commerce")}
                      value={rule.timing}
                      data={[
                        {
                          value: "immediate",
                          label: __("Immediately", "smartcloud-commerce"),
                        },
                        {
                          value: "period_end",
                          label: __(
                            "At period end",
                            "smartcloud-commerce",
                          ),
                        },
                      ]}
                      onChange={(v) =>
                        update((d) => {
                          d.families[fi].transitions[ri].timing = v;
                        })
                      }
                    />
                    <Select
                      label={__("Proration", "smartcloud-commerce")}
                      value={rule.proration}
                      data={[
                        {
                          value: "none",
                          label: __("None", "smartcloud-commerce"),
                        },
                        {
                          value: "create_prorations",
                          label: __(
                            "Create prorations",
                            "smartcloud-commerce",
                          ),
                        },
                        {
                          value: "always_invoice",
                          label: __(
                            "Invoice immediately",
                            "smartcloud-commerce",
                          ),
                        },
                      ]}
                      onChange={(v) =>
                        update((d) => {
                          d.families[fi].transitions[ri].proration = v;
                        })
                      }
                    />
                    <Button
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        askRemove(
                          __("subscription rule", "smartcloud-commerce"),
                          (d) => {
                            d.families[fi].transitions.splice(ri, 1);
                          },
                        )
                      }
                    >
                      {__("Remove rule", "smartcloud-commerce")}
                    </Button>
                  </Stack>
                </Card>
              ))}
              <Button
                variant="light"
                onClick={() =>
                  update((d) => {
                    d.families[fi].transitions.push({
                      fromOfferId: "",
                      toOfferId: "",
                      timing: "period_end",
                      proration: "none",
                    });
                  })
                }
              >
                {__("Add transition", "smartcloud-commerce")}
              </Button>
            </Stack>
          </Card>
        );
      })}
    </Stack>
  );
}
