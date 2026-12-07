import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Stack, Text, TextInput } from '@mantine/core';
import { __ } from '@wordpress/i18n';

type Props = { disabled: boolean; contextKey: string; getContext: () => string; enroll: (code: string) => Promise<unknown> };
export function RuntimeRegistration({disabled,contextKey,getContext,enroll}: Props) {
  const [code,setCode]=useState(''); const [working,setWorking]=useState(false); const [message,setMessage]=useState('');
  const active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const register=async()=>{
    const value=code; setCode(''); setWorking(true); setMessage('');
    const current=()=>active.current && getContext()===contextKey;
    try { await enroll(value); if(current()) setMessage(__('Deployment registered.', 'smartcloud-commerce')); }
    catch { if(current()) setMessage(__('Unable to register the deployment. Check the code and administrator sign-in.', 'smartcloud-commerce')); }
    finally { if(current()) setWorking(false); }
  };
  return <details><summary>{__('Advanced deployment registration', 'smartcloud-commerce')}</summary><Stack gap="sm" mt="sm"><Text size="sm">{__('Use the one-use code provided by the workspace owner.', 'smartcloud-commerce')}</Text><TextInput label={__('Deployment registration code', 'smartcloud-commerce')} value={code} disabled={disabled||working} onChange={e=>setCode(e.currentTarget.value)}/><Button variant="light" disabled={disabled||working||!code} onClick={()=>void register()}>{__('Register deployment', 'smartcloud-commerce')}</Button>{message&&<Alert role="status">{message}</Alert>}</Stack></details>;
}
