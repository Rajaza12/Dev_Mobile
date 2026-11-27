import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/state/AuthProvider";
import { Button } from "../../../shared/components/Button";
import { Card } from "../../../shared/components/Card";
import { TextField } from "../../../shared/components/TextField";
import {
  createSchool,
  listSchools,
  type SchoolSummary,
} from "../api/schoolsApi";
import { useAppTheme } from "../../../../styles/theme";

function makeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function SchoolsScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const {
    session,
    activeMembership,
    refreshCurrentUser,
    selectMembership,
  } = useAuth();
  const [schools, setSchools] = useState<SchoolSummary[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadSchools = useCallback(async () => {
    if (!session || !activeMembership) {
      setIsLoading(false);
      setErrorMessage(t("authSessionExpired"));
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      setSchools(await listSchools(session, activeMembership));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t("authUnexpectedError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeMembership, session, t]);

  useFocusEffect(
    useCallback(() => {
      void loadSchools();
    }, [loadSchools]),
  );

  const create = async () => {
    if (!session || !activeMembership) {
      setErrorMessage(t("authSessionExpired"));
      return;
    }
    const normalizedName = name.trim();
    const normalizedSlug = slug.trim().toLowerCase();
    if (
      normalizedName.length < 2 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)
    ) {
      setErrorMessage(t("schoolInvalidInput"));
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const school = await createSchool(session, activeMembership, {
        name: normalizedName,
        slug: normalizedSlug,
      });
      const user = await refreshCurrentUser();
      const membership = user.memberships.find(
        (item) => item.schoolId === school.id,
      );
      if (membership) {
        selectMembership(membership.id);
      }
      setName("");
      setSlug("");
      setSlugEdited(false);
      setSuccessMessage(t("schoolCreated", { name: school.name }));
      setSchools(await listSchools(session, activeMembership));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t("authUnexpectedError"),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {t("schoolsTitle")}
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
        {t("schoolsDescription")}
      </Text>

      <Card style={styles.formCard}>
        <TextField
          label={t("schoolName")}
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (!slugEdited) {
              setSlug(makeSlug(value));
            }
          }}
          maxLength={120}
          autoCapitalize="words"
          returnKeyType="next"
        />
        <TextField
          label={t("schoolSlug")}
          value={slug}
          onChangeText={(value) => {
            setSlug(value);
            setSlugEdited(true);
          }}
          maxLength={80}
          autoCapitalize="none"
          autoCorrect={false}
          helperText={t("schoolSlugHint")}
          returnKeyType="done"
        />
        <Button
          label={t("createSchool")}
          onPress={() => void create()}
          loading={isSaving}
          disabled={
            name.trim().length < 2 ||
            !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim().toLowerCase())
          }
        />
      </Card>

      {errorMessage ? (
        <Text
          accessibilityRole="alert"
          style={[styles.message, { color: theme.colors.danger }]}
        >
          {errorMessage}
        </Text>
      ) : null}
      {successMessage ? (
        <Text
          accessibilityRole="status"
          style={[styles.message, { color: theme.colors.primary }]}
        >
          {successMessage}
        </Text>
      ) : null}

      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        {t("schoolsList")}
      </Text>
      {isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : schools.length === 0 ? (
        <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
          {t("schoolsEmpty")}
        </Text>
      ) : (
        schools.map((school) => {
          const membership = session?.user.memberships.find(
            (item) => item.schoolId === school.id,
          );
          const selected = school.id === activeMembership?.schoolId;
          return (
            <Pressable
              key={school.id}
              accessibilityRole={membership ? "button" : undefined}
              accessibilityState={{ selected }}
              disabled={!membership}
              onPress={() => {
                if (membership) {
                  selectMembership(membership.id);
                }
              }}
            >
              <Card
                style={{
                  ...styles.schoolCard,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                }}
              >
                <View style={styles.schoolCopy}>
                  <Text
                    style={[styles.schoolName, { color: theme.colors.text }]}
                  >
                    {school.name}
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: theme.colors.muted }]}
                  >
                    {school.slug}
                  </Text>
                </View>
                {selected ? (
                  <Text style={{ color: theme.colors.primary }}>
                    {t("schoolActive")}
                  </Text>
                ) : null}
              </Card>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    gap: 14,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  formCard: {
    gap: 16,
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: "700",
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  schoolCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
  },
  schoolCopy: {
    flex: 1,
    gap: 4,
  },
  schoolName: {
    fontSize: 16,
    fontWeight: "700",
  },
});
