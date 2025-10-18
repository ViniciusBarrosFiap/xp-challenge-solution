import React, { useRef, useState, useEffect } from "react";
import { View, Text, Button, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { Camera, CameraType } from "expo-camera";
import type { CameraCapturedPicture } from "expo-camera";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";

export default function FaceAuth() {
  const [temPermissao, setTemPermissao] = useState<boolean | null>(null);
  const [carregando, setCarregando] = useState(false);
  const cameraRef = useRef<Camera | null>(null);
  const router = useRouter();
  const { user, setUser } = useAuth();

  const API_URL = "http://192.168.0.1:8000/autenticar"; // Substitua pelo IP do servidor FastAPI

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setTemPermissao(status === "granted");
    })();
  }, []);

  const autenticarRosto = async () => {
    if (!cameraRef.current) return;
    setCarregando(true);

    try {
      const foto = await cameraRef.current.takePictureAsync({ base64: true });
      const resposta = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ imagem_base64: foto.base64 || "" }),
      });

      const data = await resposta.json();
      if (data.autenticado) {
        Alert.alert("Acesso liberado", `Bem-vindo(a), ${data.usuario}!`);
        setUser({ ...user, isFaceAuthenticated: true });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Falha", "Rosto não reconhecido, tente novamente.");
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Falha ao se comunicar com o servidor.");
    } finally {
      setCarregando(false);
    }
  };

  if (temPermissao === null) return <View />;
  if (temPermissao === false) return <Text>Permissão da câmera negada</Text>;

  return (
    <View style={styles.container}>
      <Camera style={styles.camera} ref={cameraRef} />
      {carregando ? (
        <ActivityIndicator size="large" color="#00AEEF" />
      ) : (
        <Button title="Autenticar com Rosto" onPress={autenticarRosto} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 1, justifyContent: "flex-end" },
});