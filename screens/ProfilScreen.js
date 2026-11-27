import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Text,
  View,
  StyleSheet,
} from 'react-native';
import BoutonAction from '../components/BoutonAction';
import CarteInfo from '../components/CarteInfo';
import { useAppTheme } from '../styles/theme';

export default function ProfilScreen() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [photoDisponible, setPhotoDisponible] = useState(true);

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.contenu}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.carteProfil}>
        {photoDisponible ? (
          <Image
            source={{ uri: 'https://i.pravatar.cc/300?img=12' }}
            onError={() => setPhotoDisponible(false)}
            style={styles.photo}
          />
        ) : (
          <View style={[styles.photo, styles.photoSecours]}>
            <Text style={styles.initiales}>4I</Text>
          </View>
        )}
        <Text style={styles.nom}>Étudiant Gestion Scolaire</Text>
        <Text style={styles.filiere}>4IIR · Développement mobile</Text>
        <Text style={styles.etablissement}>
          École Marocaine des Sciences de l’Ingénieur
        </Text>
        <BoutonAction
          titre="Afficher un message"
          onPress={() =>
            Alert.alert(
              'Bienvenue',
              'Votre profil étudiant est prêt à être consulté.',
            )
          }
          style={styles.bouton}
        />
      </View>

      <Text style={styles.titreSection}>À propos</Text>
      <CarteInfo
        titre="Gestion Scolaire"
        description="Une application de démonstration pour suivre les étudiants, les cours, les notes et l’emploi du temps."
      />
    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  contenu: {
    padding: 20,
    paddingBottom: 36,
  },
  carteProfil: {
    alignItems: 'center',
    padding: 22,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  photo: {
    width: 116,
    height: 116,
    marginBottom: 16,
    borderRadius: 58,
    backgroundColor: theme.colors.softGreen,
  },
  photoSecours: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initiales: {
    color: theme.colors.primary,
    fontSize: 30,
    fontWeight: '800',
  },
  nom: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  filiere: {
    marginTop: 7,
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  etablissement: {
    marginTop: 8,
    color: theme.colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  bouton: {
    alignSelf: 'stretch',
    marginTop: 20,
  },
  titreSection: {
    marginTop: 26,
    marginBottom: 12,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
});
