"use client";
import { ApolloProvider as OriginProvider } from "@apollo/client";
import { memo, useMemo } from "react";
import type { FC, ReactNode } from "react";
import { ApolloClient } from "@/graphql";

type Props = {
	children: ReactNode;
};

const ApolloProvider: FC<Props> = (props) => {
	const { children } = props;
	const client = useMemo(() => {
		// 再レンダリングでclientを生成しないようにする
		return ApolloClient();
	}, []);

	return <OriginProvider client={client}>{children}</OriginProvider>;
};

export default memo(ApolloProvider);
