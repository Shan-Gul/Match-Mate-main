// src/screens/ActionTrack.js

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  Animated,
  Image,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import LinearGradient from 'react-native-linear-gradient';
import ActionTrackStyle from '../styles/ActionTrackStyle'; // create similar to BallVisionStyle
import AntDesign from 'react-native-vector-icons/AntDesign';
import Icon from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import RNPickerSelect from 'react-native-picker-select';

const ActionTrack = () => {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [bowlerName, setBowlerName] = useState('');
  const [bowlerType, setBowlerType] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const openModal = () => {
    setModalVisible(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setModalVisible(false));
  };

  const pickVideo = async () => {
    if (!bowlerName.trim()) {
      Alert.alert('Error', 'Please enter the bowler\'s name.');
      return;
    }
    if (!bowlerType) {
      Alert.alert('Error', 'Please select the bowler type.');
      return;
    }

    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.video],
      });
      navigation.navigate('ActionPreview', {
        video: result,
        bowlerName,
        bowlerType,
      });
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        Alert.alert('Error', 'Failed to pick video.');
        console.error(err);
      }
    }
  };

  return (
    <ScrollView style={[ActionTrackStyle.container, { backgroundColor: colors.background }]}>
      <View style={ActionTrackStyle.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AntDesign name="caretleft" size={25} color="#EB001B" />
        </TouchableOpacity>
        <Text style={[ActionTrackStyle.title, { color: colors.text }]}>Action Track</Text>
        <Icon name="info" size={23} color="#f79e1b" style={ActionTrackStyle.icon} />
      </View>

      <View style={ActionTrackStyle.content}>
        <TextInput
          style={[ActionTrackStyle.input, { color: colors.text, borderColor: colors.border }]}
          placeholder="Enter Bowler's Name"
          placeholderTextColor={colors.placeholder}
          value={bowlerName}
          onChangeText={setBowlerName}
        />

        <RNPickerSelect
          onValueChange={(value) => setBowlerType(value)}
          items={[
            { label: 'Fast Bowler', value: 'fast' },
            { label: 'Spinner', value: 'spinner' },
          ]}
          placeholder={{ label: 'Select Bowler Type', value: null }}
          style={{
            inputIOS: ActionTrackStyle.picker,
            inputAndroid: ActionTrackStyle.picker,
          }}
        />

        <TouchableOpacity onPress={pickVideo}>
          <LinearGradient
            colors={['#000000', '#434343']}
            start={{ x: 1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={ActionTrackStyle.button}
          >
            <View style={ActionTrackStyle.buttonContent}>
              <Ionicons name="videocam" size={30} color="red" />
              <Text style={[ActionTrackStyle.buttonText, { color: '#fff' }]}>Upload Video</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity onPress={openModal} style={ActionTrackStyle.howToUse}>
          <Text style={[ActionTrackStyle.howToUseText, { color: '#fff' }]}>HOW TO USE</Text>
        </TouchableOpacity>
      </View>

      <Modal transparent={true} animationType="none" visible={modalVisible} onRequestClose={closeModal}>
        <View style={ActionTrackStyle.modalOverlay}>
          <Animated.View style={[ActionTrackStyle.modalContainer, { opacity: fadeAnim }]}>
            <Text style={ActionTrackStyle.modalTitle}>How To Record Action</Text>
            <Text style={ActionTrackStyle.modalText}>1. Enter the bowler's name and type.</Text>
            <Text style={ActionTrackStyle.modalText}>2. Upload a side-view bowling video.</Text>
            <Text style={ActionTrackStyle.modalText}>3. Get a detailed analysis of your bowling action.</Text>
            <TouchableOpacity style={ActionTrackStyle.closeButton} onPress={closeModal}>
              <Text style={ActionTrackStyle.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </ScrollView>
  );
};

export default ActionTrack;
