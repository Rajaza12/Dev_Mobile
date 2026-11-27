import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AuthApiError } from "../../auth/api/authApi";
import { useAuth } from "../../auth/state/AuthProvider";
import { Button } from "../../../shared/components/Button";
import { Card } from "../../../shared/components/Card";
import { TextField } from "../../../shared/components/TextField";
import {
  createStudent,
  getStudent,
  updateStudent,
  type CreateStudentInput,
  type StudentInput,
} from "../api/studentsApi";
import { useAppTheme } from "../../../../styles/theme";

type Gender = NonNullable<StudentInput["gender"]>;

const genders: Gender[] = ["UNSPECIFIED", "FEMALE", "MALE"];

export function StudentFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session, activeMembership } = useAuth();
  const isEditing = Boolean(id);
  const canEdit = Boolean(
    activeMembership &&
    ["SUPER_ADMIN", "DIRECTOR", "ADMINISTRATOR"].includes(
      activeMembership.role,
    ),
  );
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [studentNumber, setStudentNumber] = useState("");
  const [email, setEmail] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [gender, setGender] = useState<Gender>("UNSPECIFIED");
  const [isActive, setIsActive] = useState(true);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStudent = useCallback(async () => {
    if (!id || !session || !activeMembership) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const student = await getStudent(session, activeMembership, id);
      setFirstName(student.firstName);
      setLastName(student.lastName);
      setStudentNumber(student.studentNumber);
      setBirthDate(student.birthDate ?? "");
      setGender(student.gender ?? "UNSPECIFIED");
      setIsActive(student.isActive);
      setIsReadOnly(
        !["SUPER_ADMIN", "DIRECTOR", "ADMINISTRATOR"].includes(
          activeMembership.role,
        ),
      );
    } catch (error) {
      setIsReadOnly(true);
      setErrorMessage(
        error instanceof Error ? error.message : t("authUnexpectedError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeMembership, id, session, t]);

  useFocusEffect(
    useCallback(() => {
      void loadStudent();
    }, [loadStudent]),
  );

  const formIsReadOnly = isEditing ? isReadOnly : !canEdit;

  const save = async () => {
    setErrorMessage(null);
    if (!session || !activeMembership) {
      setErrorMessage(t("authSessionExpired"));
      return;
    }

    const normalizedBirthDate = birthDate.trim();
    if (
      normalizedBirthDate &&
      !/^\d{4}-\d{2}-\d{2}$/.test(normalizedBirthDate)
    ) {
      setErrorMessage(t("studentsBirthDateFormat"));
      return;
    }

    if (!isEditing && (!email.trim() || initialPassword.length < 12)) {
      setErrorMessage(t("studentAccountRequired"));
      return;
    }

    const input: StudentInput = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      ...(normalizedBirthDate ? { birthDate: normalizedBirthDate } : {}),
      ...(isEditing ? { isActive } : {}),
    };
    setIsSaving(true);
    try {
      if (id) {
        await updateStudent(session, activeMembership, id, input);
      } else {
        const accountInput: CreateStudentInput = {
          ...input,
          email: email.trim().toLowerCase(),
          password: initialPassword,
        };
        await createStudent(session, activeMembership, accountInput);
      }
      router.back();
    } catch (error) {
      setErrorMessage(
        error instanceof AuthApiError || error instanceof Error
          ? error.message
          : t("authUnexpectedError"),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const changeActiveState = async () => {
    if (!id || !session || !activeMembership) {
      return;
    }
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const student = await getStudent(session, activeMembership, id);
      await updateStudent(session, activeMembership, id, {
        firstName: student.firstName,
        lastName: student.lastName,
        isActive: !isActive,
      });
      setIsActive(!isActive);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t("authUnexpectedError"),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const title = formIsReadOnly
    ? t("studentsRecord")
    : isEditing
      ? t("editStudent")
      : t("newStudent");

  if (isLoading) {
    return (
      <View
        style={[styles.centered, { backgroundColor: theme.colors.background }]}
      >
        <Text style={{ color: theme.colors.muted }}>
          {t("studentsLoading")}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      {isEditing ? (
        <Text style={[styles.hint, { color: theme.colors.muted }]}>
          {t("studentsMatricule")}: {studentNumber}
        </Text>
      ) : null}

      <Card style={styles.formCard}>
        <TextField
          label={t("studentsFirstName")}
          value={firstName}
          onChangeText={setFirstName}
          editable={!formIsReadOnly}
          maxLength={100}
          autoCapitalize="words"
          returnKeyType="next"
        />
        <TextField
          label={t("studentsLastName")}
          value={lastName}
          onChangeText={setLastName}
          editable={!formIsReadOnly}
          maxLength={100}
          autoCapitalize="words"
          returnKeyType="next"
        />
        {!isEditing ? (
          <>
            <TextField
              label={t("email")}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              maxLength={254}
              returnKeyType="next"
            />
            <TextField
              label={t("password")}
              value={initialPassword}
              onChangeText={setInitialPassword}
              secureTextEntry
              autoCapitalize="none"
              maxLength={128}
              helperText={t("studentPasswordHint")}
              returnKeyType="next"
            />
          </>
        ) : null}
        <TextField
          label={t("studentsBirthDate")}
          value={birthDate}
          onChangeText={setBirthDate}
          editable={!formIsReadOnly}
          placeholder="2015-03-12"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>
            {t("studentsGender")}
          </Text>
          <View style={styles.genderOptions}>
            {genders.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: gender === option }}
                disabled={formIsReadOnly}
                onPress={() => setGender(option)}
                style={[
                  styles.genderOption,
                  {
                    borderColor:
                      gender === option
                        ? theme.colors.primary
                        : theme.colors.border,
                    backgroundColor:
                      gender === option
                        ? theme.colors.softGreen
                        : theme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.genderText,
                    {
                      color:
                        gender === option
                          ? theme.colors.primary
                          : theme.colors.text,
                    },
                  ]}
                >
                  {t(`gender_${option}`)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {isEditing ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>
              {t("studentsStatus")}
            </Text>
            <Button
              label={t(isActive ? "studentsActive" : "studentsInactive")}
              onPress={() => void changeActiveState()}
              variant={isActive ? "secondary" : "outline"}
              disabled={formIsReadOnly}
              loading={isSaving}
            />
          </View>
        ) : null}
      </Card>

      {errorMessage ? (
        <Text
          accessibilityRole="alert"
          style={[styles.error, { color: theme.colors.danger }]}
        >
          {errorMessage}
        </Text>
      ) : null}

      {!formIsReadOnly ? (
        <Button
          label={t("save")}
          onPress={() => void save()}
          loading={isSaving}
          disabled={
            !firstName.trim() ||
            !lastName.trim() ||
            (!isEditing &&
              (!email.trim() || initialPassword.length < 12))
          }
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    gap: 16,
    padding: 20,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
  },
  hint: {
    fontSize: 13,
  },
  formCard: {
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  genderOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  genderOption: {
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  genderText: {
    fontSize: 13,
    fontWeight: "600",
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
});
