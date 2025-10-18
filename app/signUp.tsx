import { useAuth } from "@/context/AuthContext";
import "@/global.css";
import { useRouter } from "expo-router";
import { useState, useRef } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  Alert,
  StyleSheet,
} from "react-native";
import { Camera, CameraType } from "expo-camera";
import * as FileSystem from "expo-file-system";

export default function SignUp() {
  const { signUp } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const emailRegex =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const [showErrorMessage, setShowErrorMessage] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoadingSignUp, setIsLoadingSignUp] = useState<boolean>(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const cameraRef = useRef<Camera | null>(null);

  // Solicita permissão da câmera
  const requestPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasCameraPermission(status === "granted");
  };

  // Captura a foto do rosto
  const captureFace = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.6,
      });
      if (photo?.base64) {
        setPhotoBase64(photo.base64);
        Alert.alert("Foto capturada", "Rosto registrado com sucesso!");
      }
    }
  };

  const handleRegister = async () => {
    setShowErrorMessage(false);
    setIsLoadingSignUp(true);

    if (
      username.length === 0 ||
      email.length === 0 ||
      password.length === 0 ||
      confirmPassword.length === 0
    ) {
      setErrorMessage("Preencha todos os campos para criar sua conta!");
      setShowErrorMessage(true);
      setIsLoadingSignUp(false);
      return;
    }

    if (password.length < 6) {
      setErrorMessage("A senha deve ter ao menos 6 caracteres.");
      setShowErrorMessage(true);
      setIsLoadingSignUp(false);
      return;
    }

    if (!emailRegex.test(email)) {
      setErrorMessage("Formato de email inválido.");
      setShowErrorMessage(true);
      setIsLoadingSignUp(false);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Os campos de senha não são iguais.");
      setShowErrorMessage(true);
      setIsLoadingSignUp(false);
      return;
    }

    if (!photoBase64) {
      Alert.alert("Atenção", "Você precisa capturar seu rosto antes de prosseguir.");
      setIsLoadingSignUp(false);
      return;
    }

    try {
      // 1️⃣ Cadastra o usuário normalmente no Firebase
      await signUp(username, email, password);

      // 2️⃣ Registra o rosto na API facial
      const response = await fetch("http://127.0.0.1:8000/cadastrar", {
        method: "POST",
        body: new FormData(),
      });

      // Cria o form data
      const formData = new FormData();
      formData.append("nome", username);
      formData.append("imagem_base64", photoBase64);

      const facialResponse = await fetch("http://127.0.0.1:8000/cadastrar", {
        method: "POST",
        body: formData,
      });

      if (facialResponse.ok) {
        Alert.alert("Sucesso", "Cadastro facial realizado com sucesso!");
        router.replace("/signIn");
      } else {
        Alert.alert("Aviso", "Cadastro facial falhou, tente novamente.");
      }
    } catch (error) {
      console.error(error);
      setErrorMessage("Erro ao criar conta. Tente novamente.");
      setShowErrorMessage(true);
    } finally {
      setIsLoadingSignUp(false);
    }
  };

  // Solicita permissão assim que o componente monta
  useState(() => {
    requestPermission();
  });

  if (hasCameraPermission === null) {
    return <Text>Solicitando permissão da câmera...</Text>;
  }

  if (hasCameraPermission === false) {
    return <Text>Permissão para câmera negada. Vá nas configurações e habilite.</Text>;
  }

  return (
    <View className="flex-1 justify-center items-center bg-black w-full">
      <View className="w-4/5 justify-center items-center">
        <View className="flex flex-row justify-center items-center w-11/12 mb-10">
          <Image
            source={require("@/assets/images/logos/investyou-logo.png")}
            style={{ width: "50%" }}
            resizeMode="contain"
          />
        </View>

        <Text className="text-white text-2xl font-semibold">Crie sua conta!</Text>

        <TextInput
          onChangeText={setUsername}
          value={username}
          placeholder="Nome"
          textContentType="name"
          className="py-2 px-2 my-4 bg-zinc-800 text-white text-base rounded-md w-full placeholder:text-white"
        />

        <TextInput
          onChangeText={setEmail}
          value={email}
          placeholder="Email"
          textContentType="emailAddress"
          className="py-2 px-2 mb-4 bg-zinc-800 text-white text-base rounded-md w-full placeholder:text-white"
        />

        <TextInput
          onChangeText={setPassword}
          value={password}
          secureTextEntry
          placeholder="Senha"
          textContentType="password"
          className="py-2 px-2 mb-4 bg-zinc-800 text-white text-base rounded-md w-full placeholder:text-white"
        />

        <TextInput
          onChangeText={setConfirmPassword}
          value={confirmPassword}
          secureTextEntry
          placeholder="Confirmar senha"
          textContentType="password"
          className="py-2 px-2 mb-8 bg-zinc-800 text-white text-base rounded-md w-full placeholder:text-white"
        />

        {/* Câmera e captura facial */}
        <View style={styles.cameraContainer}>
          <Camera style={styles.camera} ref={cameraRef} type={CameraType.front} />
          <Pressable onPress={captureFace} className="bg-yellow-500 py-2 mt-4 w-full rounded-md">
            <Text className="text-center text-base font-semibold text-black">
              Capturar Rosto
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={handleRegister}
          className="bg-yellow-400 py-2 mb-4 w-full rounded-md"
        >
          {isLoadingSignUp ? (
            <ActivityIndicator size={21} color="#000000" />
          ) : (
            <Text className="text-center text-base font-semibold">Criar minha conta</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.replace("/signIn")}
          className="bg-transparent py-2 mb-4 w-full rounded-md"
        >
          <Text className="text-center text-base font-semibold text-white underline">
            Já tenho uma conta
          </Text>
        </Pressable>
      </View>

      {showErrorMessage && <Text className="text-red-400">{errorMessage}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    width: "100%",
    height: 250,
    marginBottom: 20,
    borderRadius: 10,
    overflow: "hidden",
  },
  camera: {
    flex: 1,
    justifyContent: "flex-end",
  },
});
